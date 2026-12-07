import { createHmac, timingSafeEqual } from 'crypto';
import type {
	IDataObject,
	IHookFunctions,
	INodeType,
	INodeTypeDescription,
	IWebhookFunctions,
	IWebhookResponseData,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError, NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

import { extractStatusCode, testingBotApiRequest } from '../TestingBot/GenericFunctions';

/** Deliveries older or newer than this are rejected as possible replays. */
const SIGNATURE_TOLERANCE_SECONDS = 5 * 60;

interface StoredWebhook extends IDataObject {
	id: number;
	secret: string;
}

/**
 * Keyed by webhook URL: the test URL (while listening for a test event) and
 * the production URL (while the workflow is active) each get their own
 * TestingBot webhook, and neither may overwrite the other's ID or secret.
 */
interface StaticWebhookData extends IDataObject {
	webhooks?: { [url: string]: StoredWebhook };
}

function storedWebhooks(data: StaticWebhookData): { [url: string]: StoredWebhook } {
	if (!data.webhooks || typeof data.webhooks !== 'object') data.webhooks = {};
	return data.webhooks;
}

export function verifySignature(
	secret: string,
	timestampHeader: string | undefined,
	signatureHeader: string | undefined,
	rawBody: string,
	nowSeconds: number,
): { valid: true } | { valid: false; reason: string } {
	if (!timestampHeader || !signatureHeader) {
		return {
			valid: false,
			reason: 'Missing X-TestingBot-Timestamp or X-TestingBot-Signature header',
		};
	}
	const timestamp = Number(timestampHeader);
	if (!Number.isFinite(timestamp)) {
		return { valid: false, reason: 'Invalid X-TestingBot-Timestamp header' };
	}
	if (Math.abs(nowSeconds - timestamp) > SIGNATURE_TOLERANCE_SECONDS) {
		return { valid: false, reason: 'X-TestingBot-Timestamp is more than 5 minutes off' };
	}
	const expected = createHmac('sha256', secret)
		.update(`${timestampHeader}.${rawBody}`)
		.digest('hex');
	const received = signatureHeader.trim().replace(/^sha256=/i, '');
	const expectedBuffer = Buffer.from(expected, 'utf8');
	const receivedBuffer = Buffer.from(received, 'utf8');
	if (
		expectedBuffer.length !== receivedBuffer.length ||
		!timingSafeEqual(expectedBuffer, receivedBuffer)
	) {
		return { valid: false, reason: 'Signature does not match' };
	}
	return { valid: true };
}

export class TestingBotTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'TestingBot Trigger',
		name: 'testingBotTrigger',
		icon: { light: 'file:testingbot.svg', dark: 'file:testingbot.dark.svg' },
		group: ['trigger'],
		version: 1,
		subtitle: '=On test finished',
		description: 'Starts the workflow when a test finishes on TestingBot',
		defaults: {
			name: 'TestingBot Trigger',
		},
		inputs: [],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'testingBotApi',
				required: true,
			},
		],
		webhooks: [
			{
				name: 'default',
				httpMethod: 'POST',
				responseMode: 'onReceived',
				path: 'webhook',
			},
		],
		properties: [
			{
				displayName:
					'TestingBot allows at most 5 webhooks per team. This trigger uses one while the workflow is active, and one more while you listen for a test event. The API key needs permission to manage integrations.',
				name: 'notice',
				type: 'notice',
				default: '',
			},
			{
				displayName: 'Event',
				name: 'event',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'Test Finished',
						value: 'testFinished',
						description: 'A test on TestingBot finished',
					},
				],
				default: 'testFinished',
			},
			{
				displayName: 'Options',
				name: 'options',
				type: 'collection',
				placeholder: 'Add Option',
				default: {},
				options: [
					{
						displayName: 'Failed Tests Only',
						name: 'failedOnly',
						type: 'boolean',
						default: false,
						description: 'Whether to trigger only when a test fails',
					},
					{
						displayName: 'Grid',
						name: 'grid',
						type: 'options',
						options: [
							{
								name: 'All',
								value: 'ALL',
								description: 'Browsers, simulators, emulators and real devices',
							},
							{
								name: 'Virtual',
								value: 'VIRTUAL',
								description: 'Browsers, simulators and emulators',
							},
							{ name: 'Real Devices', value: 'REAL', description: 'Real iOS and Android devices' },
						],
						default: 'ALL',
						description: 'Which tests to trigger on',
					},
					{
						displayName: 'Name Filter',
						name: 'nameFilter',
						type: 'string',
						default: '',
						placeholder: 'e.g. checkout*',
						description:
							'Only trigger for tests whose name matches this pattern (* matches anything). Tests without a name are matched on their build.',
					},
				],
			},
		],
	};

	webhookMethods = {
		default: {
			async checkExists(this: IHookFunctions): Promise<boolean> {
				const webhooks = storedWebhooks(this.getWorkflowStaticData('node') as StaticWebhookData);
				const webhookUrl = this.getNodeWebhookUrl('default') as string;
				const stored = webhooks[webhookUrl];
				if (!stored) return false;
				try {
					const webhook = (await testingBotApiRequest.call(
						this,
						'GET',
						`/webhooks/${stored.id}`,
					)) as IDataObject;
					if (webhook.url === webhookUrl && stored.secret) return true;
					this.logger.debug(
						`TestingBot webhook ${stored.id} points elsewhere now; creating a new one`,
					);
					delete webhooks[webhookUrl];
					return false;
				} catch (error) {
					if (extractStatusCode(error) === 404) {
						this.logger.debug(`TestingBot webhook ${stored.id} no longer exists`);
						delete webhooks[webhookUrl];
						return false;
					}
					throw new NodeApiError(this.getNode(), error as JsonObject);
				}
			},

			async create(this: IHookFunctions): Promise<boolean> {
				const webhooks = storedWebhooks(this.getWorkflowStaticData('node') as StaticWebhookData);
				const webhookUrl = this.getNodeWebhookUrl('default') as string;
				const options = this.getNodeParameter('options', {}) as IDataObject;

				// A webhook for this exact URL can only be ours (the URL carries this
				// node's webhook ID). If an earlier run left one behind without its
				// signing secret, remove it so we never leak toward the 5-per-team cap.
				const existing = (await testingBotApiRequest.call(this, 'GET', '/webhooks', undefined, {
					count: 50,
				})) as { data?: IDataObject[] };
				for (const webhook of existing?.data ?? []) {
					if (webhook.url === webhookUrl) {
						await testingBotApiRequest.call(this, 'DELETE', `/webhooks/${webhook.id as number}`);
					}
				}

				const workflow = this.getWorkflow();
				const body: IDataObject = {
					url: webhookUrl,
					name: `n8n: ${workflow.name ?? workflow.id ?? 'workflow'}`.slice(0, 255),
					http_method: 'POST',
					failure_only: Boolean(options.failedOnly),
					alert_types: (options.grid as string) || 'ALL',
				};
				if (options.nameFilter) body.name_filter = options.nameFilter;

				const response = (await testingBotApiRequest.call(
					this,
					'POST',
					'/webhooks',
					body,
				)) as IDataObject;
				if (response?.id === undefined || !response.signing_secret) {
					throw new NodeOperationError(
						this.getNode(),
						'TestingBot did not return a webhook ID and signing secret',
					);
				}
				webhooks[webhookUrl] = {
					id: response.id as number,
					secret: response.signing_secret as string,
				};
				return true;
			},

			async delete(this: IHookFunctions): Promise<boolean> {
				const webhooks = storedWebhooks(this.getWorkflowStaticData('node') as StaticWebhookData);
				const webhookUrl = this.getNodeWebhookUrl('default') as string;
				const stored = webhooks[webhookUrl];
				if (!stored) return true;
				try {
					await testingBotApiRequest.call(this, 'DELETE', `/webhooks/${stored.id}`);
				} catch (error) {
					if (extractStatusCode(error) !== 404) {
						this.logger.warn(
							`Could not delete TestingBot webhook ${stored.id}: ${(error as Error).message}`,
						);
						return false;
					}
					this.logger.debug(`TestingBot webhook ${stored.id} was already deleted`);
				}
				delete webhooks[webhookUrl];
				return true;
			},
		},
	};

	async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
		const req = this.getRequestObject();
		const secrets = Object.values(
			storedWebhooks(this.getWorkflowStaticData('node') as StaticWebhookData),
		)
			.map((stored) => stored.secret)
			.filter((secret) => Boolean(secret));

		const reject = (status: number, message: string): IWebhookResponseData => {
			this.logger.warn(`Rejected TestingBot webhook delivery: ${message}`);
			const res = this.getResponseObject();
			res.status(status).json({ error: message }).end();
			return { noWebhookResponse: true };
		};

		if (secrets.length === 0) {
			return reject(
				401,
				'No signing secret stored for this trigger. Deactivate and activate the workflow to create a new webhook.',
			);
		}

		const rawBody =
			(req as unknown as { rawBody?: Buffer }).rawBody?.toString('utf8') ??
			JSON.stringify(req.body ?? {});
		const now = Math.floor(Date.now() / 1000);
		let failure = 'Signature does not match';
		let verified = false;
		for (const secret of secrets) {
			const result = verifySignature(
				secret,
				req.header('x-testingbot-timestamp'),
				req.header('x-testingbot-signature'),
				rawBody,
				now,
			);
			if (result.valid) {
				verified = true;
				break;
			}
			failure = result.reason;
		}
		if (!verified) return reject(401, failure);

		const body = this.getBodyData();
		return {
			workflowData: [this.helpers.returnJsonArray(body)],
		};
	}
}
