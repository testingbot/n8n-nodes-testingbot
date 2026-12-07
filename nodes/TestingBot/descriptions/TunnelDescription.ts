import type { INodeProperties } from 'n8n-workflow';

export const tunnelOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['tunnel'] } },
		options: [
			{
				name: 'Delete',
				value: 'delete',
				description: 'Close a running tunnel',
				action: 'Delete a tunnel',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Get the tunnels that are running for your account',
				action: 'Get many tunnels',
			},
		],
		default: 'getAll',
	},
];

export const tunnelFields: INodeProperties[] = [
	{
		displayName: 'Tunnel ID',
		name: 'tunnelId',
		type: 'string',
		required: true,
		default: '',
		description: 'The numeric tunnel ID, from Tunnel > Get Many',
		displayOptions: { show: { resource: ['tunnel'], operation: ['delete'] } },
	},
];
