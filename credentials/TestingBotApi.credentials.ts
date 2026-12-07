import type {
	IAuthenticateGeneric,
	Icon,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class TestingBotApi implements ICredentialType {
	name = 'testingBotApi';

	displayName = 'TestingBot API';

	icon: Icon = {
		light: 'file:../nodes/TestingBot/testingbot.svg',
		dark: 'file:../nodes/TestingBot/testingbot.dark.svg',
	};

	documentationUrl = 'https://testingbot.com/support/api';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description: 'Your TestingBot API key, shown at https://testingbot.com/members/user/edit',
		},
		{
			displayName: 'API Secret',
			name: 'apiSecret',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description: 'Your TestingBot API secret, shown next to the API key',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			auth: {
				username: '={{$credentials.apiKey}}',
				password: '={{$credentials.apiSecret}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: 'https://api.testingbot.com/v1',
			url: '/user',
			method: 'GET',
		},
	};
}
