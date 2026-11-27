import { Amplify } from "aws-amplify";

const cognitoConfig = {
  Auth: {
    Cognito: {
      userPoolId: import.meta.env.VITE_COGNITO_USER_POOL_ID || "",
      userPoolClientId: import.meta.env.VITE_COGNITO_CLIENT_ID || "",
      loginWith: {
        email: true,
      },
    },
  },
};

const cognitoConfigured =
  Boolean(cognitoConfig.Auth.Cognito.userPoolId) &&
  Boolean(cognitoConfig.Auth.Cognito.userPoolClientId);

if (cognitoConfigured) {
  Amplify.configure(cognitoConfig);
}

export { cognitoConfigured };
