import type { INodeProperties } from 'n8n-workflow';

const showFor = (operation: string[]) => ({ show: { resource: ['build'], operation } });

export const buildOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['build'] } },
		options: [
			{
				name: 'Delete',
				value: 'delete',
				description: 'Delete a build and the tests in it',
				action: 'Delete a build',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Get many builds',
				action: 'Get many builds',
			},
			{
				name: 'Get Tests',
				value: 'getTests',
				description: 'Get the tests in a build',
				action: 'Get the tests in a build',
			},
		],
		default: 'getAll',
	},
];

export const buildFields: INodeProperties[] = [
	{
		displayName: 'Build ID',
		name: 'buildId',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. 3697956 or nightly-2026-12-07',
		description:
			'The numeric build ID, or the build identifier your tests send as the build capability',
		displayOptions: showFor(['getTests', 'delete']),
	},
	{
		displayName: 'Return All',
		name: 'returnAll',
		type: 'boolean',
		default: false,
		description: 'Whether to return all results or only up to a given limit',
		displayOptions: showFor(['getAll', 'getTests']),
	},
	{
		displayName: 'Limit',
		name: 'limit',
		type: 'number',
		typeOptions: { minValue: 1 },
		default: 50,
		description: 'Max number of results to return',
		displayOptions: {
			show: { resource: ['build'], operation: ['getAll', 'getTests'], returnAll: [false] },
		},
	},
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: showFor(['getTests']),
		options: [
			{
				displayName: 'Status',
				name: 'status',
				type: 'options',
				options: [
					{ name: 'Failed', value: 'failed' },
					{ name: 'Passed', value: 'passed' },
					{ name: 'Unknown', value: 'unknown' },
				],
				default: 'failed',
				description: 'Only tests with this result',
			},
		],
	},
	{
		displayName: 'Simplify',
		name: 'simplify',
		type: 'boolean',
		default: true,
		description:
			'Whether to return a simplified version of the response instead of the raw data. Leaves out logs and thumbnails.',
		displayOptions: showFor(['getTests']),
	},
];
