output "vpc_id" {
  description = "NOVA STORE VPC ID"
  value       = module.networking.vpc_id
}

output "public_subnet_ids" {
  description = "Public subnet IDs"
  value       = module.networking.public_subnet_ids
}

output "private_subnet_ids" {
  description = "Private subnet IDs"
  value       = module.networking.private_subnet_ids
}

output "lambda_security_group_id" {
  description = "Lambda security group ID"
  value       = module.networking.lambda_security_group_id
}

output "aurora_security_group_id" {
  description = "Aurora security group ID"
  value       = module.networking.aurora_security_group_id
}

output "opensearch_security_group_id" {
  description = "OpenSearch security group ID"
  value       = module.networking.opensearch_security_group_id
}
