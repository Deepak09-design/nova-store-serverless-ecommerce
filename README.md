<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:0b1f45,100:ff9900&height=200&section=header&text=NOVA%20STORE&fontColor=ffffff&fontSize=60&animation=fadeIn" alt="NOVA STORE" width="100%" />
</p>

<p align="center">
  <img src="https://readme-typing-svg.demolab.com?font=Fira+Code&size=22&pause=1000&color=FF9900&center=true&vCenter=true&width=600&lines=Serverless+E-Commerce+on+AWS;Lambda+%2B+API+Gateway+%2B+DynamoDB;CI%2FCD+with+GitHub+Actions+and+OIDC" alt="Serverless e-commerce on AWS" />
</p>

<p align="center">
  <img src="https://skillicons.dev/icons?i=aws,react,vite,githubactions,github" alt="AWS, React, Vite, GitHub Actions, GitHub" />
</p>

<p align="center">
  <a href="https://github.com/Deepak09-design/nova-store-serverless-ecommerce/actions/workflows/deploy-frontend.yml"><img src="https://github.com/Deepak09-design/nova-store-serverless-ecommerce/actions/workflows/deploy-frontend.yml/badge.svg" alt="Deployment status" /></a>
  <img src="https://img.shields.io/website?url=https%3A%2F%2Fdgl7ebvdwpyj2.cloudfront.net&label=live%20site" alt="Live site status" />
  <img src="https://img.shields.io/github/last-commit/Deepak09-design/nova-store-serverless-ecommerce" alt="Last commit" />
  <img src="https://komarev.com/ghpvc/?username=Deepak09-design-nova-store&label=Visitors&color=ff9900" alt="Visitor count" />
</p>

<p align="center">
  <a href="https://dgl7ebvdwpyj2.cloudfront.net"><img src="https://img.shields.io/badge/%F0%9F%9B%92_VISIT_THE_STORE-Click_here-FF9900?style=for-the-badge" alt="Visit the store" /></a>
</p>

---

## 📌 Overview

**NOVA STORE** is a serverless e-commerce application and cloud engineering portfolio project built with AWS managed services. It brings together a React frontend, API-based backend services, managed data storage, queue-based order-processing infrastructure, identity management, edge delivery and automated frontend deployment.

## 🏗️ Architecture

```mermaid
flowchart TD
    U([👤 Customer]) --> CF[CloudFront]
    WAF[🛡️ AWS WAF] -. protects .-> CF
    CF --> S3[(S3 React Frontend)]
    U -->|sign in| COG[🔐 Cognito]
    U -->|API calls| API[API Gateway HTTP API]

    subgraph APP[Compute and Data]
      API --> LP[Products Lambda] --> DP[(Products Table)]
      API --> LC[Cart Lambda] --> DC[(Cart Table)]
      API --> LO[Orders Lambda] --> DO[(Orders Table)]
    end

    subgraph ASYNC[Order Processing]
      LO --> Q[[SQS Order Queue]] --> OP[Order Processor Lambda]
      EB{{EventBridge Rule}} -. SQS target .-> Q
    end

    subgraph CICD[CI/CD]
      GH[GitHub Actions] -->|OIDC| ROLE[IAM Deploy Role]
    end
    ROLE --> S3
    ROLE --> CF

    CW[📊 CloudWatch Monitoring]

    classDef aws fill:#232f3e,stroke:#ff9900,stroke-width:2px,color:#ffffff
    class CF,WAF,S3,COG,API,LP,LC,LO,DP,DC,DO,Q,OP,EB,ROLE,CW,GH aws
```

### 🎮 Explore the design: click a step

<details>
<summary><b>1️⃣ Open the store 🌐</b></summary>

CloudFront delivers the React app stored in S3, with AWS WAF filtering requests at the edge.
</details>

<details>
<summary><b>2️⃣ Sign in 🔐</b></summary>

Amazon Cognito is the identity service for users.
</details>

<details>
<summary><b>3️⃣ Shop 🛍️</b></summary>

API Gateway routes requests to the product and cart Lambdas, each backed by DynamoDB.
</details>

<details>
<summary><b>4️⃣ Order 📦</b></summary>

The design uses the orders Lambda, DynamoDB, an SQS queue and an order processor Lambda. End-to-end testing is on the roadmap.
</details>

## 🧰 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite |
| Delivery | CloudFront, S3 |
| API | API Gateway (HTTP API) |
| Compute | AWS Lambda |
| Database | DynamoDB |
| Messaging | SQS, EventBridge |
| Security | Cognito, WAF, IAM |
| Monitoring | CloudWatch |
| CI/CD | GitHub Actions, OIDC |
| Region | `us-east-1` |

## 🚀 CI/CD Pipeline

```mermaid
sequenceDiagram
    autonumber
    participant Dev as Developer
    participant GH as GitHub Actions
    participant IAM as AWS IAM
    participant S3 as Amazon S3
    participant CF as CloudFront
    Dev->>GH: Push to main
    GH->>GH: npm ci and build
    GH->>IAM: Present OIDC token
    IAM-->>GH: Temporary credentials
    GH->>S3: Sync build
    GH->>CF: Invalidate cache
```

Workflow file: `.github/workflows/deploy-frontend.yml`. It runs on frontend or workflow changes to `main`, or manually.

## 🔒 Security

- No long-lived AWS access keys are configured in the workflow.
- The IAM trust policy restricts role assumption to this repository.
- Deployment permissions are scoped to the frontend S3 bucket and CloudFront distribution.
- Cognito handles identity, and WAF is associated with CloudFront.

## 📂 Repository Structure

```text
nova-store-serverless-ecommerce/
├── .github/workflows/deploy-frontend.yml
├── frontend/
├── backend/
├── deploy/
└── README.md
```

## ✅ Validation

- [x] Frontend build succeeded in GitHub Actions
- [x] AWS deployment role assumed through OIDC
- [x] Frontend synced to Amazon S3
- [x] CloudFront invalidation succeeded
- [x] Live endpoint returned HTTP `200 OK`
- [x] CloudFront distribution reported `Deployed`

> These checks cover frontend deployment and availability, not every end-to-end e-commerce feature.

## 💰 Cost Awareness

Serverless does not mean free. Review AWS Billing, CloudWatch log retention, and S3, CloudFront and WAF usage. Delete unused resources after preserving project evidence.

## 🗺️ Roadmap

- [ ] End-to-end tests for registration, login, cart, checkout and order history
- [ ] Verify and document order-event publishing and processing
- [ ] Backend tests, linting and test stages in CI/CD
- [ ] Infrastructure as code for remaining resources
- [ ] Monitoring dashboards, alerts and log retention
- [ ] Frontend rollback procedure
- [ ] Screenshots and a deployment guide

## 👨‍💻 Author

**Deepak Gouda** · Cloud & DevOps Engineering Portfolio Project

GitHub: [Deepak09-design](https://github.com/Deepak09-design)

<p align="center">
  <img src="https://readme-typing-svg.demolab.com?font=Fira+Code&size=22&pause=1200&color=FF9900&center=true&vCenter=true&width=600&lines=Thanks+for+visiting+%F0%9F%98%8A;Feedback+is+welcome+%F0%9F%92%AC;Like+it%3F+Leave+a+star+%E2%AD%90" alt="Thanks for visiting" />
</p>