# Rebuild the site when published content changes.
#
#   DynamoDB stream ──> EventBridge Pipe (filter) ──> API destination ──> GitHub
#
# The pages are pre-rendered by the frontend deploy, so a project or article
# saved in /admin kept generic meta tags (link previews, search engines) until
# the next deploy by hand. Each pipe follows a content table and starts the
# publish-content workflow, which rebuilds the code that is already live.
#
# No Lambda: the pipe filters and calls GitHub by itself. Several saves in a
# row do not pile up, because GitHub keeps one waiting run per concurrency
# group.

locals {
  published = { status = { S = ["published"] } }

  # Projects are updated in place: a change matters if the project was, or is
  # now, public. An article gets a new item per version, so its previous status
  # is not in the event, and any new version may publish or unpublish it.
  filters = {
    projects = [
      { dynamodb = { NewImage = local.published } },
      { dynamodb = { OldImage = local.published } },
    ]
    learning = [
      { eventName = ["INSERT"] },
      { eventName = ["REMOVE"] },
    ]
  }
}

data "aws_iam_policy_document" "assume" {
  statement {
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["pipes.amazonaws.com"]
    }

    condition {
      test     = "StringEquals"
      variable = "aws:SourceAccount"
      values   = [data.aws_caller_identity.current.account_id]
    }
  }
}

data "aws_caller_identity" "current" {}

resource "aws_iam_role" "pipes" {
  name               = "${var.project_name}-content-publish"
  description        = "Assumed by the EventBridge pipes that publish content."
  assume_role_policy = data.aws_iam_policy_document.assume.json
}

data "aws_iam_policy_document" "pipes" {
  statement {
    sid = "ReadContentStreams"
    actions = [
      "dynamodb:DescribeStream",
      "dynamodb:GetRecords",
      "dynamodb:GetShardIterator",
      "dynamodb:ListStreams",
    ]
    resources = values(var.stream_arns)
  }

  statement {
    sid       = "StartWorkflow"
    actions   = ["events:InvokeApiDestination"]
    resources = [aws_cloudwatch_event_api_destination.github.arn]
  }
}

resource "aws_iam_role_policy" "pipes" {
  name   = "content-publish"
  role   = aws_iam_role.pipes.id
  policy = data.aws_iam_policy_document.pipes.json
}

# EventBridge keeps the token in a Secrets Manager secret of its own (free).
resource "aws_cloudwatch_event_connection" "github" {
  name               = "${var.project_name}-github"
  description        = "GitHub token that starts the publish-content workflow."
  authorization_type = "API_KEY"

  auth_parameters {
    api_key {
      key   = "Authorization"
      value = "Bearer ${var.github_token}"
    }
  }
}

resource "aws_cloudwatch_event_api_destination" "github" {
  name                             = "${var.project_name}-publish-content"
  description                      = "Starts the publish-content workflow on GitHub."
  connection_arn                   = aws_cloudwatch_event_connection.github.arn
  http_method                      = "POST"
  invocation_endpoint              = "https://api.github.com/repos/${var.github_repository}/actions/workflows/${var.workflow_file}/dispatches"
  invocation_rate_limit_per_second = 1
}

resource "aws_pipes_pipe" "content" {
  for_each = var.stream_arns

  name        = "${var.project_name}-publish-${each.key}"
  description = "Publishes changes of the ${each.key} table."
  role_arn    = aws_iam_role.pipes.arn
  source      = each.value
  target      = aws_cloudwatch_event_api_destination.github.arn

  source_parameters {
    filter_criteria {
      dynamic "filter" {
        for_each = local.filters[each.key]

        content {
          pattern = jsonencode(filter.value)
        }
      }
    }

    # One event per call: the content is not sent, only the fact it changed.
    # A lost event is made up for by the next change or deploy, so failures
    # are retried for an hour and not stored.
    dynamodb_stream_parameters {
      starting_position             = "LATEST"
      batch_size                    = 1
      maximum_retry_attempts        = 5
      maximum_record_age_in_seconds = 3600
    }
  }

  target_parameters {
    input_template = jsonencode({ ref = "main" })

    http_parameters {
      header_parameters = {
        Accept                 = "application/vnd.github+json"
        "X-GitHub-Api-Version" = "2022-11-28"
      }
    }
  }

  # The role must be able to read the stream when the pipe is created.
  depends_on = [aws_iam_role_policy.pipes]
}

# GitHub tokens expire: without this, content would silently stop updating.
resource "aws_cloudwatch_metric_alarm" "failed" {
  for_each = aws_pipes_pipe.content

  alarm_name          = "${each.value.name}-failed"
  alarm_description   = "GitHub refused to publish content (expired token?). See infra/README.md, \"Publish content automatically\"."
  namespace           = "AWS/EventBridge/Pipes"
  metric_name         = "ExecutionFailed"
  dimensions          = { PipeName = each.value.name }
  statistic           = "Sum"
  period              = 300
  evaluation_periods  = 1
  threshold           = 1
  comparison_operator = "GreaterThanOrEqualToThreshold"
  treat_missing_data  = "notBreaching"

  alarm_actions = [var.alerts_topic_arn]
}
