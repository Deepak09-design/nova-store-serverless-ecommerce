import { Amplify } from "aws-amplify";

const cognitoConfig = {
  Auth: {
    Cognito: {
      userPoolId: import.meta.env.VITE_COGNITO_USER_POOL_ID,
      userPoolClientId: import.meta.env.VITE_COGNITO_CLIENT_ID,
      loginWith: {
        email: true,
      },
    },
  },
};

Amplify.configure(cognitoConfig);

export const cognitoConfigured = Boolean(
  cognitoConfig.Auth.Cognito.userPoolId &&
  cognitoConfig.Auth.Cognito.userPoolClientId
);
