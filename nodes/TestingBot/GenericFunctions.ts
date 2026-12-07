import type {
	IDataObject,
	IExecuteFunctions,
	IHookFunctions,
	IHttpRequestMethods,
	IHttpRequestOptions,
	ILoadOptionsFunctions,
	IWebhookFunctions,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError } from 'n8n-workflow';

export const BASE_URL = 'https://api.testingbot.com/v1';

export const CREDENTIAL_NAME = 'testingBotApi';

/** Largest page the TestingBot list endpoints accept is 500; 100 keeps responses small. */
const PAGE_SIZE = 100;

type TestingBotContext =
	| IExecuteFunctions
	| ILoadOptionsFunctions
	| IHookFunctions
	| IWebhookFunctions;

/**
 * The TestingBot API answers errors as `{ "error": "..." }` (Grape). Dig that
 * message out of whatever shape the request helper wrapped it in, so the user
 * sees "You can have at most 5 webhooks. Delete one first." instead of a
 * generic "Unprocessable Entity".
 */
export function extractApiMessage(error: unknown): string | undefined {
	const candidates: unknown[] = [];
	const err = error as IDataObject & {
		response?: { data?: unknown; body?: unknown };
		cause?: { response?: { data?: unknown; body?: unknown } };
		context?: { data?: unknown };
	};
	candidates.push(
		err?.response?.data,
		err?.response?.body,
		err?.cause?.response?.data,
		err?.cause?.response?.body,
		err?.context?.data,
		err?.error,
	);
	for (let candidate of candidates) {
		if (candidate === undefined || candidate === null) continue;
		if (typeof candidate === 'string') {
			try {
				candidate = JSON.parse(candidate);
			} catch {
				const text = candidate as string;
				if (text.trim() !== '' && text.length < 500) return text;
				continue;
			}
		}
		if (typeof candidate === 'object' && candidate !== null) {
			const body = candidate as IDataObject;
			for (const key of ['error', 'message', 'errors']) {
				const value = body[key];
				if (typeof value === 'string' && value.trim() !== '') return value;
				if (Array.isArray(value) && value.length > 0) return value.map(String).join(', ');
			}
		}
	}
	return undefined;
}

export function extractStatusCode(error: unknown): number | undefined {
	const err = error as {
		httpCode?: string | number;
		statusCode?: number;
		status?: number;
		response?: { status?: number; statusCode?: number };
		cause?: { response?: { status?: number } };
	};
	const code =
		err?.response?.status ??
		err?.response?.statusCode ??
		err?.cause?.response?.status ??
		err?.statusCode ??
		err?.status ??
		(err?.httpCode !== undefined ? Number(err.httpCode) : undefined);
	return typeof code === 'number' && !Number.isNaN(code) ? code : undefined;
}

export async function testingBotApiRequest(
	this: TestingBotContext,
	method: IHttpRequestMethods,
	endpoint: string,
	body?: IDataObject | FormData,
	qs?: IDataObject,
	extra: Partial<IHttpRequestOptions> = {},
	itemIndex?: number,
): Promise<unknown> {
	const options: IHttpRequestOptions = {
		method,
		url: `${BASE_URL}${endpoint}`,
		json: true,
		...extra,
	};
	if (qs && Object.keys(qs).length > 0) options.qs = qs;
	if (body !== undefined && method !== 'GET' && method !== 'DELETE') options.body = body;

	try {
		return await this.helpers.httpRequestWithAuthentication.call(this, CREDENTIAL_NAME, options);
	} catch (error) {
		const message = extractApiMessage(error);
		const statusCode = extractStatusCode(error);
		let description: string | undefined;
		if (statusCode === 401) {
			description =
				'Check the API key and secret. An account that has not confirmed its email address also gets a 401.';
		} else if (statusCode === 403) {
			description =
				'Your TestingBot role or this API key does not have permission for this action.';
		}
		throw new NodeApiError(this.getNode(), error as JsonObject, {
			...(message ? { message } : {}),
			...(description ? { description } : {}),
			...(statusCode ? { httpCode: String(statusCode) } : {}),
			...(itemIndex !== undefined ? { itemIndex } : {}),
		});
	}
}

/**
 * Pages through a `{ data: [...], meta: { offset, count, total } }` list
 * endpoint with `count` and `offset`.
 */
export async function testingBotApiRequestAllItems(
	this: IExecuteFunctions | ILoadOptionsFunctions,
	endpoint: string,
	qs: IDataObject = {},
	limit?: number,
	itemIndex?: number,
): Promise<IDataObject[]> {
	const results: IDataObject[] = [];
	let offset = 0;
	for (;;) {
		const remaining = limit === undefined ? PAGE_SIZE : Math.min(PAGE_SIZE, limit - results.length);
		if (remaining <= 0) break;
		const response = (await testingBotApiRequest.call(
			this,
			'GET',
			endpoint,
			undefined,
			{ ...qs, offset, count: remaining },
			{},
			itemIndex,
		)) as { data?: IDataObject[]; meta?: { total?: number } };
		const page = Array.isArray(response?.data) ? response.data : [];
		results.push(...page);
		offset += page.length;
		const total = response?.meta?.total;
		if (page.length < remaining) break;
		if (typeof total === 'number' && offset >= total) break;
	}
	return limit === undefined ? results : results.slice(0, limit);
}

/**
 * Build identifiers are free text and may contain slashes ("main/123"); the
 * API routes them with a splat, so keep the slashes and encode each segment.
 */
export function encodeBuildId(id: string): string {
	return String(id)
		.split('/')
		.map((segment) => encodeURIComponent(segment))
		.join('/');
}

/** Accepts `tb://abc`, `abc` or a numeric id and returns what the storage routes expect. */
export function normalizeAppId(id: string): string {
	return String(id)
		.trim()
		.replace(/^tb:\/\//i, '');
}
