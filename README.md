# NOVA STORE — Serverless E-Commerce Platform on AWS

<p align="center">
  <strong>A cloud-native e-commerce platform with serverless backend services, managed AWS infrastructure, and automated frontend delivery.</strong>
</p>

<p align="center">
  <a href="https://dgl7ebvdwpyj2.cloudfront.net">Live Application</a> ·
  <a href="https://github.com/Deepak09-design/nova-store-serverless-ecommerce">GitHub Repository</a> ·
  <a href="https://github.com/Deepak09-design/nova-store-serverless-ecommerce/actions">GitHub Actions</a>
</p>

---

## Overview

**NOVA STORE** is a serverless e-commerce application and cloud engineering portfolio project built using AWS managed services. The project brings together a web frontend, API-based backend services, managed data storage, asynchronous order-processing infrastructure, identity management, edge delivery, and automated deployment.

The project demonstrates how AWS services can be assembled into a modular application architecture while reducing the need to manage traditional servers.

> **Project focus:** serverless architecture, AWS service integration, identity and access management, asynchronous processing, cloud security, and CI/CD automation.

## Live Demo

| Resource | Link |
|---|---|
| 🌐 Live application | https://dgl7ebvdwpyj2.cloudfront.net |
| 💻 Source code | https://github.com/Deepak09-design/nova-store-serverless-ecommerce |
| ⚙️ CI/CD runs | https://github.com/Deepak09-design/nova-store-serverless-ecommerce/actions |

## Architecture

```mermaid
flowchart TD
    U[Customer / Browser] --> CF[Amazon CloudFront]
    CF --> S3F[Amazon S3 - Frontend]
    U --> API[Amazon API Gateway - HTTP API]
    API --> AUTH[Amazon Cognito]
    API --> LP[Products Lambda]
    API --> LC[Cart Lambda]
    API --> LO[Orders Lambda]
    LP --> DP[(Amazon DynamoDB - Products)]
    LC --> DC[(Amazon DynamoDB - Cart)]
    LO --> DO[(Amazon DynamoDB - Orders)]
    LO --> Q[Amazon SQS - Order Queue]
    Q --> OP[Order Processor Lambda]
    EB[Amazon EventBridge - Event Bus and Rule] -. Event routing configured .-> Q
    CF --> WAF[AWS WAF]
    G[GitHub Actions] -->|OIDC role assumption| IAM[IAM Deployment Role]
    IAM --> S3F
    IAM --> CF
```

<details>
<summary><strong>Architecture notes</strong></summary>

- Amazon CloudFront delivers the frontend through a global content delivery network.
- Amazon S3 stores the deployed frontend assets.
- Amazon API Gateway provides the HTTP API entry point for backend services.
- AWS Lambda hosts the backend functions.
- Amazon DynamoDB provides application data storage.
- Amazon SQS provides queue infrastructure for asynchronous order processing.
- AWS Lambda includes an order processor function for queue-based processing.
- Amazon Cognito provides user identity and authentication infrastructure.
- AWS WAF provides web application filtering at the CloudFront layer.
- Amazon EventBridge bus, rule, and SQS target infrastructure have been configured.
- GitHub Actions authenticates to AWS through OIDC and an IAM role for frontend deployment.

</details>

## Technology Stack

| Category | Technology |
|---|---|
| Frontend | React |
| Frontend build | Vite |
| Web delivery | Amazon CloudFront |
| Static hosting | Amazon S3 |
| API | Amazon API Gateway — HTTP API |
| Compute | AWS Lambda |
| Database | Amazon DynamoDB |
| Queue | Amazon SQS |
| Event routing | Amazon EventBridge |
| Authentication | Amazon Cognito |
| Web protection | AWS WAF |
| Monitoring / logs | Amazon CloudWatch |
| CI/CD | GitHub Actions |
| AWS authentication for CI/CD | GitHub OIDC + IAM |
| Cloud provider | Amazon Web Services |
| Region | US East (N. Virginia) — `us-east-1` |

## AWS Services and Their Roles

### Frontend delivery

- **Amazon S3:** stores the compiled frontend application.
- **Amazon CloudFront:** distributes the frontend to users and provides the application's delivery endpoint.
- **GitHub Actions:** builds the frontend and synchronizes the build output to the S3 bucket.

### Backend services

- **Amazon API Gateway:** exposes the application's HTTP API.
- **AWS Lambda:** runs backend functionality without provisioning application servers.
- **Amazon DynamoDB:** stores product, cart, and order data in separate tables.

### Order-processing infrastructure

- **Amazon SQS:** provides queue infrastructure for order-processing workloads.
- **AWS Lambda:** includes a dedicated order processor.
- **Amazon EventBridge:** event bus, rule, and SQS target infrastructure configured as part of the project.

### Identity and security

- **Amazon Cognito:** user authentication infrastructure.
- **AWS WAF:** web application firewall associated with CloudFront.
- **AWS IAM:** controls access to AWS resources.
- **GitHub OIDC:** allows GitHub Actions to assume an AWS IAM role without storing long-lived AWS access keys in GitHub.

### Monitoring

- **Amazon CloudWatch:** AWS monitoring and log infrastructure for the application and its services.

## CI/CD Pipeline

NOVA STORE includes a GitHub Actions workflow for frontend build and deployment.

```mermaid
flowchart TD
    A[Push to main - frontend changes] --> B[GitHub Actions]
    B --> C[Checkout repository]
    C --> D[Setup Node.js]
    D --> E[Install dependencies]
    E --> F[Build React application]
    F --> G[Authenticate to AWS using OIDC]
    G --> H[Assume IAM deployment role]
    H --> I[Sync build to Amazon S3]
    I --> J[Create CloudFront invalidation]
    J --> K[Deployment completed]
```

### Pipeline stages

1. **Trigger:** frontend changes pushed to `main`, or manual workflow execution.
2. **Checkout:** retrieves the repository source.
3. **Setup:** configures Node.js.
4. **Install:** installs dependencies using `npm ci`.
5. **Build:** compiles the React application.
6. **Authentication:** GitHub Actions requests an OIDC token and assumes the AWS IAM deployment role.
7. **Deploy:** synchronizes the frontend build to the S3 bucket.
8. **Cache invalidation:** requests a CloudFront invalidation.
9. **Completion:** the workflow reports successful deployment.

### CI/CD security

The pipeline uses GitHub OIDC federation with AWS IAM.

- No long-lived AWS access keys are configured in the workflow.
- The IAM trust policy restricts role assumption to the intended GitHub repository.
- Deployment permissions are scoped to the frontend S3 bucket and CloudFront distribution.
- GitHub Actions has the `id-token: write` and `contents: read` workflow permissions required for this workflow.

## Deployment Workflow

The frontend deployment workflow is located at:

```text
.github/workflows/deploy-frontend.yml
```

The workflow deploys when frontend files or the workflow file change on `main`, and it can also be manually triggered.

### Deployment process

```text
Source changes
     |
     v
GitHub repository
     |
     v
GitHub Actions
     |
     v
React build
     |
     v
OIDC authentication to AWS
     |
     v
Amazon S3 deployment
     |
     v
CloudFront invalidation
     |
     v
Live application
```

## Repository

```text
nova-store-serverless-ecommerce/
├── .github/
│   └── workflows/
│       └── deploy-frontend.yml
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── package-lock.json
├── backend/
├── deploy/
└── README.md
```

> The tree above is a high-level illustration of the project layout. Directory contents may vary as the project evolves.

## Security Design Considerations

Security is an important part of the project's AWS implementation.

- **Identity federation:** GitHub Actions uses OIDC to authenticate to AWS.
- **IAM least privilege:** the deployment role is intended to have only the permissions required for frontend deployment.
- **Authentication:** Amazon Cognito is used as the identity service.
- **Edge protection:** AWS WAF is associated with the CloudFront distribution.
- **Managed services:** application components use AWS managed services rather than requiring manually managed application servers.

Security configuration should be reviewed regularly, including IAM policies, WAF rules, application authorization, data access, and secrets handling.

## Validation Performed

The following deployment checks have been verified:

- [x] Frontend build completed successfully in GitHub Actions.
- [x] GitHub Actions successfully assumed the AWS deployment role through OIDC.
- [x] Frontend synchronization to Amazon S3 completed successfully.
- [x] CloudFront invalidation step completed successfully.
- [x] Live CloudFront endpoint returned HTTP `200 OK`.
- [x] CloudFront distribution status reported `Deployed`.

> These checks validate the frontend deployment pipeline and endpoint availability. They do not, by themselves, confirm that every end-to-end e-commerce feature has been tested.

## Cost Awareness

This project uses managed and serverless services, but **serverless does not mean free**.

Potential cost-generating services include:

- Amazon CloudFront
- Amazon S3
- AWS WAF
- Amazon API Gateway
- AWS Lambda
- Amazon DynamoDB
- Amazon SQS
- Amazon EventBridge
- Amazon CloudWatch

Before leaving the project running:

1. Review AWS Billing and Cost Explorer.
2. Check CloudWatch log retention.
3. Review S3 storage and request costs.
4. Review CloudFront usage and invalidations.
5. Review WAF usage.
6. Delete resources that are no longer needed, after preserving project evidence.

## Skills Demonstrated

- AWS serverless architecture
- React frontend deployment
- Amazon S3 static hosting
- Amazon CloudFront distribution and cache invalidation
- Amazon API Gateway HTTP APIs
- AWS Lambda
- Amazon DynamoDB
- Amazon SQS
- Amazon EventBridge
- Amazon Cognito
- AWS WAF
- AWS IAM
- GitHub Actions
- GitHub OIDC federation
- CI/CD pipeline design and troubleshooting
- AWS CLI
- Cloud troubleshooting and deployment validation

## Future Improvements

Potential next steps for the project:

- Complete end-to-end tests for registration, login, cart, checkout, and order history.
- Verify and document order-event publishing and processing behavior.
- Add automated backend tests to CI/CD.
- Add frontend linting and test stages.
- Add infrastructure-as-code coverage for remaining resources.
- Improve monitoring dashboards, alerts, and log retention.
- Add documented rollback procedures for frontend releases.
- Add application screenshots and a detailed deployment guide.

## Author

**Deepak Gouda**

Cloud & DevOps Engineering Portfolio Project

- GitHub: [Deepak09-design](https://github.com/Deepak09-design)
- Project repository: [NOVA STORE](https://github.com/Deepak09-design/nova-store-serverless-ecommerce)

---

<p align="center">
  <strong>Built to learn, implement, troubleshoot, and deploy cloud-native solutions using AWS.</strong>
</p>
