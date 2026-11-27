# NOVA STORE - API Gateway Routes

## Products

| Method | Route | Lambda | Authentication |
|---|---|---|---|
| GET | /products | products | Public |
| GET | /products/{productId} | products | Public |
| POST | /products | products | Cognito JWT + Admin |

## Shopping Cart

| Method | Route | Lambda | Authentication |
|---|---|---|---|
| GET | /cart | cart | Cognito JWT |
| POST | /cart | cart | Cognito JWT |
| PUT | /cart/{productId} | cart | Cognito JWT |
| DELETE | /cart/{productId} | cart | Cognito JWT |

The cart Lambda must obtain the user ID from the authenticated Cognito JWT
claim `sub`. It must never trust a user ID supplied by the request body or URL.

## Orders

| Method | Route | Lambda | Authentication |
|---|---|---|---|
| POST | /orders | orders | Cognito JWT |

## Product Search

| Method | Route | Lambda | Authentication |
|---|---|---|---|
| GET | /search | search | Public |

Query parameters:
- `q`: search text
- `category`: product category
- `page`: page number
- `limit`: results per page

## Common Configuration

- API type: Amazon API Gateway HTTP API
- Integration: AWS Lambda proxy integration
- Region: us-east-1
- CORS: Configure for the CloudFront frontend domain
- Authentication: Amazon Cognito JWT authorizer for protected routes
