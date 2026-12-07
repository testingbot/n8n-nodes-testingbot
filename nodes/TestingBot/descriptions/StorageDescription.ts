import type { INodeProperties } from 'n8n-workflow';

const showFor = (operation: string[]) => ({ show: { resource: ['storage'], operation } });

export const storageOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['storage'] } },
		options: [
			{
				name: 'Delete',
				value: 'delete',
				description: 'Delete an uploaded app',
				action: 'Delete an app',
			},
			{
				name: 'Get',
				value: 'get',
				description: 'Get an uploaded app',
				action: 'Get an app',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Get many uploaded apps',
				action: 'Get many apps',
			},
			{
				name: 'Upload',
				value: 'upload',
				description: 'Upload an .apk, .aab, .ipa or .zip app and get a tb:// URL to test it with',
				action: 'Upload an app',
			},
		],
		default: 'upload',
	},
];

export const storageFields: INodeProperties[] = [
	{
		displayName: 'App ID',
		name: 'appId',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. tb://b2e40b5f117f3e6d3eb699e1',
		description: 'The app URL (tb://...), the app key, or for Delete also the numeric ID',
		displayOptions: showFor(['get', 'delete']),
	},
	{
		displayName: 'Source',
		name: 'source',
		type: 'options',
		noDataExpression: true,
		options: [
			{
				name: 'Binary File',
				value: 'binary',
				description:
					'Upload a file from an earlier node, for example HTTP Request or Read Binary File',
			},
			{
				name: 'URL',
				value: 'url',
				description: 'Let TestingBot download the app from a public URL',
			},
		],
		default: 'binary',
		displayOptions: showFor(['upload']),
	},
	{
		displayName: 'Input Binary Field',
		name: 'binaryPropertyName',
		type: 'string',
		required: true,
		default: 'data',
		hint: 'The name of the input field containing the binary file data to upload',
		displayOptions: { show: { resource: ['storage'], operation: ['upload'], source: ['binary'] } },
	},
	{
		displayName: 'App URL',
		name: 'url',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'https://example.com/builds/app-release.apk',
		description: 'Public URL TestingBot downloads the app from',
		displayOptions: { show: { resource: ['storage'], operation: ['upload'], source: ['url'] } },
	},
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: showFor(['upload']),
		options: [
			{
				displayName: 'File Name',
				name: 'fileName',
				type: 'string',
				default: '',
				placeholder: 'e.g. app-release.apk',
				description:
					'File name to upload the binary file as. Defaults to the binary file name. The extension tells TestingBot what kind of app it is.',
			},
			{
				displayName: 'Instrument (Android)',
				name: 'instrument',
				type: 'boolean',
				default: false,
				description:
					'Whether to also build an instrumented version of the APK, needed for camera image injection',
			},
		],
	},
	{
		displayName: 'Return All',
		name: 'returnAll',
		type: 'boolean',
		default: false,
		description: 'Whether to return all results or only up to a given limit',
		displayOptions: showFor(['getAll']),
	},
	{
		displayName: 'Limit',
		name: 'limit',
		type: 'number',
		typeOptions: { minValue: 1 },
		default: 50,
		description: 'Max number of results to return',
		displayOptions: { show: { resource: ['storage'], operation: ['getAll'], returnAll: [false] } },
	},
];
