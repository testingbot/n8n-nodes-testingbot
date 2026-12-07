import type { INodeProperties } from 'n8n-workflow';

const showFor = (operation: string[]) => ({ show: { resource: ['test'], operation } });

export const testOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['test'] } },
		options: [
			{
				name: 'Delete',
				value: 'delete',
				description: 'Delete a test and its assets',
				action: 'Delete a test',
			},
			{
				name: 'Get',
				value: 'get',
				description: 'Get a test',
				action: 'Get a test',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Get many tests',
				action: 'Get many tests',
			},
			{
				name: 'Stop',
				value: 'stop',
				description: 'Stop a test that is still running',
				action: 'Stop a test',
			},
			{
				name: 'Update',
				value: 'update',
				description: 'Mark a test as passed or failed, or change its name, build or status message',
				action: 'Update a test',
			},
		],
		default: 'getAll',
	},
];

export const testFields: INodeProperties[] = [
	{
		displayName: 'Test ID',
		name: 'testId',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. 56157222 or 6018963...-08843698',
		description: 'The numeric test ID or the WebDriver session ID of the test',
		displayOptions: showFor(['get', 'update', 'stop', 'delete']),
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
		displayOptions: { show: { resource: ['test'], operation: ['getAll'], returnAll: [false] } },
	},
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: showFor(['getAll']),
		options: [
			{
				displayName: 'Browser ID',
				name: 'browserId',
				type: 'number',
				default: 0,
				description:
					'Only tests that ran on this browser, as the browser_id from Browser > Get Many',
			},
			{
				displayName: 'Build',
				name: 'build',
				type: 'string',
				default: '',
				description: 'Only tests in this build (the build capability your tests send)',
			},
			{
				displayName: 'Group',
				name: 'group',
				type: 'string',
				default: '',
				description: 'Only tests tagged with this group',
			},
			{
				displayName: 'Updated Since',
				name: 'since',
				type: 'dateTime',
				default: '',
				description: 'Only tests updated at or after this time',
			},
		],
	},
	{
		displayName: 'Simplify',
		name: 'simplify',
		type: 'boolean',
		default: true,
		description:
			'Whether to return a simplified version of the response instead of the raw data. Leaves out logs, thumbnails and the rendered step list.',
		displayOptions: showFor(['get', 'getAll']),
	},
	{
		displayName: 'Update Fields',
		name: 'updateFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: showFor(['update']),
		options: [
			{
				displayName: 'Build',
				name: 'build',
				type: 'string',
				default: '',
				description: 'Build identifier to attach the test to',
			},
			{
				displayName: 'Extra',
				name: 'extra',
				type: 'string',
				default: '',
				description: 'Free-form metadata to store with the test',
			},
			{
				displayName: 'Groups',
				name: 'groups',
				type: 'string',
				default: '',
				placeholder: 'e.g. smoke, regression',
				description: 'Comma-separated groups (tags) to attach to the test',
			},
			{
				displayName: 'Name',
				name: 'name',
				type: 'string',
				default: '',
				description: 'New name for the test',
			},
			{
				displayName: 'Public',
				name: 'public',
				type: 'boolean',
				default: false,
				description: 'Whether anyone with the share link can view the test',
			},
			{
				displayName: 'Status',
				name: 'success',
				type: 'options',
				options: [
					{ name: 'Passed', value: 'passed' },
					{ name: 'Failed', value: 'failed' },
				],
				default: 'passed',
				description: 'Whether the test passed or failed',
			},
			{
				displayName: 'Status Message',
				name: 'statusMessage',
				type: 'string',
				default: '',
				description: 'Reason for the result, for example the assertion that failed',
			},
		],
	},
];
