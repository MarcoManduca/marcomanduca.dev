# Contact messages that could not be delivered.
#
# A visitor whose message fails gets an error and rarely tries again, and a
# single 503 stays well below the api-5xx alarm: each failure is alerted on.
# The backend logs one JSON line per failure, with no personal data:
#   ses_send_failed         SES refused or did not take the email
#   rate_limit_unavailable  the rate limiter could not reach DynamoDB
# (backend/src/services/contact_service.py, backend/src/utils/rate_limit.py).

locals {
  contact_failure_metric = {
    name      = "ContactFailures"
    namespace = var.project_name
  }
}

resource "aws_cloudwatch_log_metric_filter" "contact_failures" {
  name           = "${var.project_name}-contact-failures"
  log_group_name = var.log_group_name
  pattern        = "{ ($.message = \"ses_send_failed\") || ($.message = \"rate_limit_unavailable\") }"

  metric_transformation {
    name      = local.contact_failure_metric.name
    namespace = local.contact_failure_metric.namespace
    value     = "1"
  }
}

resource "aws_cloudwatch_metric_alarm" "contact_failures" {
  alarm_name          = "${var.project_name}-contact-failures"
  alarm_description   = "A contact-form message was not delivered: see the backend log."
  namespace           = local.contact_failure_metric.namespace
  metric_name         = local.contact_failure_metric.name
  statistic           = "Sum"
  period              = 300
  evaluation_periods  = 1
  threshold           = 1
  comparison_operator = "GreaterThanOrEqualToThreshold"
  treat_missing_data  = "notBreaching"

  alarm_actions = [aws_sns_topic.alerts.arn]
}
