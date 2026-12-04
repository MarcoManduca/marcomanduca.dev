output "role_arn" {
  description = "Deploy role assumed by GitHub Actions (vars.AWS_DEPLOY_ROLE_ARN)."
  value       = aws_iam_role.deploy.arn
}
