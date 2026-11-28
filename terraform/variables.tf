variable "aws_region" {
  description = "AWS region for NOVA STORE"
  type        = string
  default     = "us-east-1"
}

variable "project_name" {
  description = "Project name"
  type        = string
  default     = "nova-store"
}

variable "vpc_cidr" {
  description = "VPC IPv4 CIDR range"
  type        = string
  default     = "10.20.0.0/16"
}
