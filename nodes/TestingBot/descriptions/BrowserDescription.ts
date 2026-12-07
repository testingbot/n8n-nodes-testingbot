import type { INodeProperties } from 'n8n-workflow';

export const browserOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['browser'] } },
		options: [
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Get the browsers, simulators and emulators you can test on',
				action: 'Get many browsers',
			},
		],
		default: 'getAll',
	},
];

export const browserFields: INodeProperties[] = [
	{
		displayName: 'Return All',
		name: 'returnAll',
		type: 'boolean',
		default: false,
		description: 'Whether to return all results or only up to a given limit',
		displayOptions: { show: { resource: ['browser'], operation: ['getAll'] } },
	},
	{
		displayName: 'Limit',
		name: 'limit',
		type: 'number',
		typeOptions: { minValue: 1 },
		default: 50,
		description: 'Max number of results to return',
		displayOptions: { show: { resource: ['browser'], operation: ['getAll'], returnAll: [false] } },
	},
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: { resource: ['browser'], operation: ['getAll'] } },
		options: [
			{
				displayName: 'Browser Name',
				name: 'name',
				type: 'string',
				default: '',
				placeholder: 'e.g. firefox',
				description: 'Only this browser, for example "firefox", "safari" or "chrome"',
			},
			{
				displayName: 'Device Type',
				name: 'deviceType',
				type: 'options',
				options: [
					{ name: 'Desktop (ChromeOS)', value: 'desktop' },
					{ name: 'Phone', value: 'phone' },
					{ name: 'Tablet', value: 'tablet' },
					{ name: 'TV', value: 'tv' },
				],
				default: 'phone',
				description: 'Only simulators and emulators of this type',
			},
			{
				displayName: 'Maximum Version',
				name: 'maxVersion',
				type: 'string',
				default: '',
				placeholder: 'e.g. 130',
				description: 'Only versions at or below this one',
			},
			{
				displayName: 'Minimum Version',
				name: 'minVersion',
				type: 'string',
				default: '',
				placeholder: 'e.g. 120',
				description: 'Only versions at or above this one',
			},
			{
				displayName: 'Platform',
				name: 'platform',
				type: 'string',
				default: '',
				placeholder: 'e.g. WIN11, SEQUOIA, ANDROID',
				description: 'Only this platform, as returned in the platform field',
			},
			{
				displayName: 'Platform Name',
				name: 'platformName',
				type: 'options',
				options: [
					{ name: 'Android', value: 'Android' },
					{ name: 'iOS', value: 'iOS' },
					{ name: 'tvOS', value: 'tvOS' },
				],
				default: 'iOS',
				description: 'Only mobile simulators or emulators of this platform',
			},
		],
	},
];

export const deviceOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['device'] } },
		options: [
			{
				name: 'Get Available',
				value: 'getAvailable',
				description: 'Get the real devices you can start a test on right now',
				action: 'Get available devices',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Get the real iOS and Android devices, with their availability',
				action: 'Get many devices',
			},
		],
		default: 'getAll',
	},
];

export const deviceFields: INodeProperties[] = [
	{
		displayName: 'Return All',
		name: 'returnAll',
		type: 'boolean',
		default: true,
		description: 'Whether to return all results or only up to a given limit',
		displayOptions: { show: { resource: ['device'] } },
	},
	{
		displayName: 'Limit',
		name: 'limit',
		type: 'number',
		typeOptions: { minValue: 1 },
		default: 50,
		description: 'Max number of results to return',
		displayOptions: { show: { resource: ['device'], returnAll: [false] } },
	},
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: { resource: ['device'] } },
		options: [
			{
				displayName: 'Platform',
				name: 'platform',
				type: 'options',
				options: [
					{ name: 'Android', value: 'Android' },
					{ name: 'iOS', value: 'iOS' },
				],
				default: 'iOS',
				description: 'Only devices running this platform',
			},
		],
	},
];
