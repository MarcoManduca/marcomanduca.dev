variable "project_name" {
  description = "Prefix for resource names."
  type        = string
}

variable "github_repository" {
  description = "GitHub repository allowed to deploy, as owner/name."
  type        = string
}

variable "github_environment" {
  description = "GitHub Actions environment whose jobs may assume the deploy role."
  type        = string
  default     = "production"
}

variable "ecr_repository_name" {
  description = "Backend ECR repository the deploy pushes images to."
  type        = string
}

variable "function_name" {
  description = "Backend Lambda function the deploy points at the new image."
  type        = string
}

variable "frontend_bucket_arn" {
  description = "Frontend bucket the deploy syncs the built site to."
  type        = string
}

variable "distribution_id" {
  description = "CloudFront distribution the deploy invalidates."
  type        = string
}

variable "routes_kvs_arn" {
  description = "CloudFront key value store listing the pre-rendered routes."
  type        = string
}
