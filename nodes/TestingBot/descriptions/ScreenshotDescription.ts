import type { INodeProperties } from 'n8n-workflow';

const showFor = (operation: string[]) => ({ show: { resource: ['screenshot'], operation } });

export const screenshotOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['screenshot'] } },
		options: [
			{
				name: 'Create',
				value: 'create',
				description: 'Take screenshots of a web page in one or more browsers',
				action: 'Create screenshots',
			},
			{
				name: 'Get',
				value: 'get',
				description: 'Get a screenshot batch and its images',
				action: 'Get a screenshot batch',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Get many screenshot batches',
				action: 'Get many screenshot batches',
			},
		],
		default: 'create',
	},
];

export const screenshotFields: INodeProperties[] = [
	{
		displayName: 'Page URL',
		name: 'url',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'https://example.com',
		description: 'The page to take screenshots of',
		displayOptions: showFor(['create']),
	},
	{
		displayName: 'Resolution',
		name: 'resolution',
		type: 'string',
		required: true,
		default: '1920x1080',
		description: 'Browser window size, as width x height',
		displayOptions: showFor(['create']),
	},
	{
		displayName: 'Browsers',
		name: 'browsers',
		type: 'fixedCollection',
		typeOptions: { multipleValues: true },
		placeholder: 'Add Browser',
		required: true,
		default: { browser: [{ browserName: 'chrome', version: 'latest', os: 'WIN11' }] },
		description:
			'The browsers to take a screenshot in. Use Browser > Get Many to find names, versions and platforms.',
		displayOptions: showFor(['create']),
		options: [
			{
				displayName: 'Browser',
				name: 'browser',
				values: [
					{
						displayName: 'Browser Name',
						name: 'browserName',
						type: 'string',
						default: 'chrome',
						placeholder: 'e.g. chrome, firefox, safari, microsoftedge',
					},
					{
						displayName: 'Version',
						name: 'version',
						type: 'string',
						default: 'latest',
						placeholder: 'e.g. latest, latest-1, 130',
					},
					{
						displayName: 'Platform',
						name: 'os',
						type: 'string',
						default: 'WIN11',
						placeholder: 'e.g. WIN11, SEQUOIA, LINUX',
					},
				],
			},
		],
	},
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: showFor(['create']),
		options: [
			{
				displayName: 'Callback URL',
				name: 'callbackUrl',
				type: 'string',
				default: '',
				description: 'URL TestingBot sends a POST request to when the batch is done',
			},
			{
				displayName: 'Full Page',
				name: 'fullPage',
				type: 'boolean',
				default: false,
				description:
					'Whether to capture the whole scrollable page instead of only the visible part',
			},
			{
				displayName: 'Region',
				name: 'region',
				type: 'string',
				default: '',
				placeholder: 'e.g. BE',
				description: 'Two-letter country code the browsers browse from. Defaults to Belgium (BE).',
			},
			{
				displayName: 'Wait Time (Seconds)',
				name: 'waitTime',
				type: 'number',
				typeOptions: { minValue: 0, maxValue: 60 },
				default: 0,
				description: 'Seconds to wait after the page has loaded before taking the screenshot',
			},
		],
	},
	{
		displayName: 'Screenshot Batch ID',
		name: 'screenshotId',
		type: 'string',
		required: true,
		default: '',
		description: 'The ID returned by Screenshot > Create',
		displayOptions: showFor(['get']),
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
		displayOptions: {
			show: { resource: ['screenshot'], operation: ['getAll'], returnAll: [false] },
		},
	},
];
