import type {
	IDataObject,
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError, NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

import {
	browserFields,
	browserOperations,
	deviceFields,
	deviceOperations,
} from './descriptions/BrowserDescription';
import { buildFields, buildOperations } from './descriptions/BuildDescription';
import { screenshotFields, screenshotOperations } from './descriptions/ScreenshotDescription';
import { storageFields, storageOperations } from './descriptions/StorageDescription';
import { testFields, testOperations } from './descriptions/TestDescription';
import { tunnelFields, tunnelOperations } from './descriptions/TunnelDescription';
import {
	encodeBuildId,
	normalizeAppId,
	testingBotApiRequest,
	testingBotApiRequestAllItems,
} from './GenericFunctions';

/** Fields that make a test object large without telling an automation much. */
const HEAVY_TEST_FIELDS = ['logs', 'thumbs', 'steps'];

function simplifyTest(test: IDataObject): IDataObject {
	const result: IDataObject = {};
	for (const [key, value] of Object.entries(test)) {
		if (!HEAVY_TEST_FIELDS.includes(key)) result[key] = value;
	}
	return result;
}

/** IDs often arrive through expressions as numbers; normalise to a trimmed string. */
function stringParam(ctx: IExecuteFunctions, name: string, i: number): string {
	const value = ctx.getNodeParameter(name, i, '') as unknown;
	return value === undefined || value === null ? '' : String(value).trim();
}

function limitOf(ctx: IExecuteFunctions, i: number): number | undefined {
	const returnAll = ctx.getNodeParameter('returnAll', i, false) as boolean;
	return returnAll ? undefined : (ctx.getNodeParameter('limit', i, 50) as number);
}

function toItems(data: unknown): IDataObject[] {
	if (Array.isArray(data)) return data as IDataObject[];
	if (data === undefined || data === null || data === '') return [{ success: true }];
	return [data as IDataObject];
}

export class TestingBot implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'TestingBot',
		name: 'testingBot',
		icon: { light: 'file:testingbot.svg', dark: 'file:testingbot.dark.svg' },
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description:
			'Manage tests, builds, apps, screenshots and tunnels on TestingBot, a cloud of real browsers and real iOS and Android devices',
		defaults: {
			name: 'TestingBot',
		},
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'testingBotApi',
				required: true,
			},
		],
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Browser', value: 'browser' },
					{ name: 'Build', value: 'build' },
					{ name: 'Device', value: 'device' },
					{ name: 'Screenshot', value: 'screenshot' },
					{ name: 'Storage (App)', value: 'storage' },
					{ name: 'Test', value: 'test' },
					{ name: 'Tunnel', value: 'tunnel' },
				],
				default: 'test',
			},
			...testOperations,
			...testFields,
			...buildOperations,
			...buildFields,
			...browserOperations,
			...browserFields,
			...deviceOperations,
			...deviceFields,
			...storageOperations,
			...storageFields,
			...screenshotOperations,
			...screenshotFields,
			...tunnelOperations,
			...tunnelFields,
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];

		for (let i = 0; i < items.length; i++) {
			try {
				const resource = this.getNodeParameter('resource', i) as string;
				const operation = this.getNodeParameter('operation', i) as string;
				let responseData: unknown;

				if (resource === 'test') {
					responseData = await executeTest.call(this, operation, i);
				} else if (resource === 'build') {
					responseData = await executeBuild.call(this, operation, i);
				} else if (resource === 'browser') {
					responseData = await executeBrowser.call(this, operation, i);
				} else if (resource === 'device') {
					responseData = await executeDevice.call(this, operation, i);
				} else if (resource === 'storage') {
					responseData = await executeStorage.call(this, operation, i);
				} else if (resource === 'screenshot') {
					responseData = await executeScreenshot.call(this, operation, i);
				} else if (resource === 'tunnel') {
					responseData = await executeTunnel.call(this, operation, i);
				} else {
					throw new NodeOperationError(this.getNode(), `The resource "${resource}" is not known`, {
						itemIndex: i,
					});
				}

				const executionData = this.helpers.constructExecutionMetaData(
					this.helpers.returnJsonArray(toItems(responseData)),
					{ itemData: { item: i } },
				);
				returnData.push(...executionData);
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({
						json: { error: (error as Error).message },
						pairedItem: { item: i },
					});
					continue;
				}
				// Both constructors hand back an error of their own class unchanged.
				if (error instanceof NodeApiError) {
					throw new NodeApiError(this.getNode(), error as unknown as JsonObject, { itemIndex: i });
				}
				throw new NodeOperationError(this.getNode(), error as Error, { itemIndex: i });
			}
		}

		return [returnData];
	}
}

async function executeTest(
	this: IExecuteFunctions,
	operation: string,
	i: number,
): Promise<unknown> {
	if (operation === 'getAll') {
		const filters = this.getNodeParameter('filters', i, {}) as IDataObject;
		const simplify = this.getNodeParameter('simplify', i, true) as boolean;
		const qs: IDataObject = {};
		if (filters.build) qs.build = filters.build;
		if (filters.group) qs.group = filters.group;
		if (filters.browserId) qs.browser_id = filters.browserId;
		if (filters.since) qs.since = Math.floor(new Date(filters.since as string).getTime() / 1000);
		if (simplify) qs.skip_fields = 'logs,thumbs';
		const tests = await testingBotApiRequestAllItems.call(this, '/tests', qs, limitOf(this, i), i);
		return simplify ? tests.map(simplifyTest) : tests;
	}

	const testId = encodeURIComponent(stringParam(this, 'testId', i));

	if (operation === 'get') {
		const simplify = this.getNodeParameter('simplify', i, true) as boolean;
		const qs: IDataObject = simplify ? { skip_fields: 'logs,thumbs' } : {};
		const test = (await testingBotApiRequest.call(
			this,
			'GET',
			`/tests/${testId}`,
			undefined,
			qs,
			{},
			i,
		)) as IDataObject;
		return simplify ? simplifyTest(test) : test;
	}

	if (operation === 'update') {
		const fields = this.getNodeParameter('updateFields', i, {}) as IDataObject;
		const test: IDataObject = {};
		if (fields.success !== undefined) test.success = fields.success === 'passed';
		if (fields.name !== undefined) test.name = fields.name;
		if (fields.statusMessage !== undefined) test.status_message = fields.statusMessage;
		if (fields.build !== undefined) test.build = fields.build;
		if (fields.extra !== undefined) test.extra = fields.extra;
		if (fields.public !== undefined) test.public = fields.public;
		const body: IDataObject = {};
		if (Object.keys(test).length > 0) body.test = test;
		if (fields.groups) {
			body.groups = String(fields.groups)
				.split(',')
				.map((group) => group.trim())
				.filter((group) => group !== '');
		}
		if (Object.keys(body).length === 0) {
			throw new NodeOperationError(this.getNode(), 'Add at least one field to update', {
				itemIndex: i,
			});
		}
		const response = (await testingBotApiRequest.call(
			this,
			'PUT',
			`/tests/${testId}`,
			body,
			undefined,
			{},
			i,
		)) as IDataObject;
		if (response && response.success === false) {
			throw new NodeOperationError(
				this.getNode(),
				(response.error as string) || 'TestingBot did not update the test',
				{ itemIndex: i },
			);
		}
		return { id: stringParam(this, 'testId', i), ...response };
	}

	if (operation === 'stop') {
		return await testingBotApiRequest.call(
			this,
			'PUT',
			`/tests/${testId}/stop`,
			{},
			undefined,
			{},
			i,
		);
	}

	if (operation === 'delete') {
		return await testingBotApiRequest.call(
			this,
			'DELETE',
			`/tests/${testId}`,
			undefined,
			undefined,
			{},
			i,
		);
	}

	throw new NodeOperationError(this.getNode(), `The operation "${operation}" is not known`, {
		itemIndex: i,
	});
}

async function executeBuild(
	this: IExecuteFunctions,
	operation: string,
	i: number,
): Promise<unknown> {
	if (operation === 'getAll') {
		return await testingBotApiRequestAllItems.call(this, '/builds', {}, limitOf(this, i), i);
	}

	const buildId = encodeBuildId(stringParam(this, 'buildId', i));

	if (operation === 'getTests') {
		const filters = this.getNodeParameter('filters', i, {}) as IDataObject;
		const simplify = this.getNodeParameter('simplify', i, true) as boolean;
		const qs: IDataObject = {};
		if (filters.status) qs.status = filters.status;
		if (simplify) qs.skip_fields = 'logs,thumbs';
		const tests = await testingBotApiRequestAllItems.call(
			this,
			`/builds/${buildId}`,
			qs,
			limitOf(this, i),
			i,
		);
		return simplify ? tests.map(simplifyTest) : tests;
	}

	if (operation === 'delete') {
		return await testingBotApiRequest.call(
			this,
			'DELETE',
			`/builds/${buildId}`,
			undefined,
			undefined,
			{},
			i,
		);
	}

	throw new NodeOperationError(this.getNode(), `The operation "${operation}" is not known`, {
		itemIndex: i,
	});
}

async function executeBrowser(
	this: IExecuteFunctions,
	operation: string,
	i: number,
): Promise<unknown> {
	if (operation !== 'getAll') {
		throw new NodeOperationError(this.getNode(), `The operation "${operation}" is not known`, {
			itemIndex: i,
		});
	}
	const filters = this.getNodeParameter('filters', i, {}) as IDataObject;
	const qs: IDataObject = {};
	if (filters.name) qs.name = filters.name;
	if (filters.platform) qs.platform = filters.platform;
	if (filters.platformName) qs.platformName = filters.platformName;
	if (filters.deviceType) qs.device_type = filters.deviceType;
	if (filters.minVersion) qs.min_version = filters.minVersion;
	if (filters.maxVersion) qs.max_version = filters.maxVersion;
	const browsers = (await testingBotApiRequest.call(
		this,
		'GET',
		'/browsers',
		undefined,
		qs,
		{},
		i,
	)) as IDataObject[];
	const limit = limitOf(this, i);
	return limit === undefined ? browsers : browsers.slice(0, limit);
}

async function executeDevice(
	this: IExecuteFunctions,
	operation: string,
	i: number,
): Promise<unknown> {
	const filters = this.getNodeParameter('filters', i, {}) as IDataObject;
	let devices: IDataObject[];
	if (operation === 'getAll') {
		const qs: IDataObject = filters.platform ? { platform: filters.platform } : {};
		devices = (await testingBotApiRequest.call(
			this,
			'GET',
			'/devices',
			undefined,
			qs,
			{},
			i,
		)) as IDataObject[];
	} else if (operation === 'getAvailable') {
		devices = (await testingBotApiRequest.call(
			this,
			'GET',
			'/devices/available',
			undefined,
			undefined,
			{},
			i,
		)) as IDataObject[];
		// This endpoint has no platform filter of its own.
		if (filters.platform) {
			const wanted = String(filters.platform).toLowerCase();
			devices = devices.filter(
				(device) => String(device.platform_name ?? '').toLowerCase() === wanted,
			);
		}
	} else {
		throw new NodeOperationError(this.getNode(), `The operation "${operation}" is not known`, {
			itemIndex: i,
		});
	}
	const limit = limitOf(this, i);
	return limit === undefined ? devices : devices.slice(0, limit);
}

async function executeStorage(
	this: IExecuteFunctions,
	operation: string,
	i: number,
): Promise<unknown> {
	if (operation === 'upload') {
		const source = this.getNodeParameter('source', i) as string;
		const options = this.getNodeParameter('options', i, {}) as IDataObject;

		if (source === 'url') {
			const body: IDataObject = { url: stringParam(this, 'url', i) };
			if (options.instrument) body.instrument = true;
			return await testingBotApiRequest.call(this, 'POST', '/storage', body, undefined, {}, i);
		}

		const binaryPropertyName = this.getNodeParameter('binaryPropertyName', i) as string;
		const binaryData = this.helpers.assertBinaryData(i, binaryPropertyName);
		const buffer = await this.helpers.getBinaryDataBuffer(i, binaryPropertyName);
		const fileName = ((options.fileName as string) || binaryData.fileName || '').trim();
		if (!fileName) {
			throw new NodeOperationError(
				this.getNode(),
				'The binary file has no file name. Set Options > File Name, for example "app-release.apk".',
				{ itemIndex: i },
			);
		}
		const form = new FormData();
		form.append(
			'file',
			new Blob([new Uint8Array(buffer)], {
				type: binaryData.mimeType || 'application/octet-stream',
			}),
			fileName,
		);
		if (options.instrument) form.append('instrument', 'true');
		return await testingBotApiRequest
			.call(this, 'POST', '/storage', form, undefined, { json: false }, i)
			.then((response: unknown) =>
				typeof response === 'string' ? (JSON.parse(response) as IDataObject) : response,
			);
	}

	if (operation === 'getAll') {
		return await testingBotApiRequestAllItems.call(this, '/storage', {}, limitOf(this, i), i);
	}

	const appId = encodeURIComponent(normalizeAppId(stringParam(this, 'appId', i)));

	if (operation === 'get') {
		return await testingBotApiRequest.call(
			this,
			'GET',
			`/storage/${appId}`,
			undefined,
			undefined,
			{},
			i,
		);
	}

	if (operation === 'delete') {
		return await testingBotApiRequest.call(
			this,
			'DELETE',
			`/storage/${appId}`,
			undefined,
			undefined,
			{},
			i,
		);
	}

	throw new NodeOperationError(this.getNode(), `The operation "${operation}" is not known`, {
		itemIndex: i,
	});
}

async function executeScreenshot(
	this: IExecuteFunctions,
	operation: string,
	i: number,
): Promise<unknown> {
	if (operation === 'create') {
		const browserRows = ((this.getNodeParameter('browsers', i, {}) as IDataObject).browser ??
			[]) as IDataObject[];
		const browsers = browserRows
			.filter((row) => row.browserName)
			.map((row) => ({
				browserName: String(row.browserName).trim(),
				version: String(row.version ?? 'latest').trim() || 'latest',
				os: String(row.os ?? '').trim(),
			}));
		if (browsers.length === 0) {
			throw new NodeOperationError(this.getNode(), 'Add at least one browser', { itemIndex: i });
		}
		const options = this.getNodeParameter('options', i, {}) as IDataObject;
		const body: IDataObject = {
			url: stringParam(this, 'url', i),
			resolution: stringParam(this, 'resolution', i),
			browsers,
		};
		if (options.waitTime) body.wait_time = options.waitTime;
		if (options.fullPage) body.fullpage = true;
		if (options.callbackUrl) body.callback_url = options.callbackUrl;
		if (options.region) body.region = options.region;
		return await testingBotApiRequest.call(this, 'POST', '/screenshots', body, undefined, {}, i);
	}

	if (operation === 'get') {
		const id = encodeURIComponent(stringParam(this, 'screenshotId', i));
		return await testingBotApiRequest.call(
			this,
			'GET',
			`/screenshots/${id}`,
			undefined,
			undefined,
			{},
			i,
		);
	}

	if (operation === 'getAll') {
		return await testingBotApiRequestAllItems.call(this, '/screenshots', {}, limitOf(this, i), i);
	}

	throw new NodeOperationError(this.getNode(), `The operation "${operation}" is not known`, {
		itemIndex: i,
	});
}

async function executeTunnel(
	this: IExecuteFunctions,
	operation: string,
	i: number,
): Promise<unknown> {
	if (operation === 'getAll') {
		return await testingBotApiRequest.call(
			this,
			'GET',
			'/tunnel/list',
			undefined,
			undefined,
			{},
			i,
		);
	}
	if (operation === 'delete') {
		const id = encodeURIComponent(stringParam(this, 'tunnelId', i));
		return await testingBotApiRequest.call(
			this,
			'DELETE',
			`/tunnel/${id}`,
			undefined,
			undefined,
			{},
			i,
		);
	}
	throw new NodeOperationError(this.getNode(), `The operation "${operation}" is not known`, {
		itemIndex: i,
	});
}
