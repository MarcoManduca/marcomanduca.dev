variable "project_name" {
  description = "Prefix for resource names."
  type        = string
}

variable "github_repository" {
  description = "GitHub repository holding the workflow, as owner/name."
  type        = string
}

variable "workflow_file" {
  description = "Workflow to start, under .github/workflows/."
  type        = string
  default     = "publish-content.yml"
}

variable "github_token" {
  description = "Fine-grained GitHub token with Actions: read and write on the repository."
  type        = string
  sensitive   = true
}

variable "stream_arns" {
  description = "DynamoDB streams to follow; keys must be projects and learning."
  type        = map(string)
}

variable "alerts_topic_arn" {
  description = "SNS topic told when GitHub refuses the call."
  type        = string
}
