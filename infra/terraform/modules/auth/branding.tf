# Sign-in pages (password, TOTP, password reset) in the site's look.
#
# Cognito "managed login" replaces the classic hosted UI: same URLs and OIDC
# flow, but with colours, corners and logo of the site, light or dark after the
# browser's setting. It needs the Essentials feature plan, the default of new
# pools. Cognito offers no custom fonts.
#
# The colours mirror the --theme-* tokens in frontend/src/index.css. Settings
# left out (identity-provider buttons, page header and footer) keep Cognito's
# defaults and are never shown here.

locals {
  # Cognito writes colours as RRGGBBAA, without "#".
  branding_palette = {
    lightMode = {
      background = "efe3c8ff"
      surface    = "f6edd7ff"
      raised     = "fbf5e6ff"
      edge       = "c9b78fff"
      accent     = "0a6275ff"
      warm       = "9c4a12ff"
      warm_hover = "7e3a0cff"
      on_warm    = "efe3c8ff"
      highlight  = "7a5a12ff"
      body       = "2e3a33ff"
      heading    = "0b3a44ff"
      muted      = "6e5e3eff"
      success    = "285e32ff"
      danger     = "a8322aff"
    }
    darkMode = {
      background = "0d1b1fff"
      surface    = "13282eff"
      raised     = "1a343bff"
      edge       = "26444cff"
      accent     = "03a9c1ff"
      warm       = "f38c30ff"
      warm_hover = "f7a455ff"
      on_warm    = "0d1b1fff"
      highlight  = "f4df6dff"
      body       = "c9d8dcff"
      heading    = "f4f0f0ff"
      muted      = "7f9aa1ff"
      success    = "34d399ff"
      danger     = "f87171ff"
    }
  }

  branding_settings = {
    categories = {
      global = {
        colorSchemeMode = "DYNAMIC" # follows the browser, like the site
        pageHeader      = { enabled = false }
        pageFooter      = { enabled = false }
        spacingDensity  = "REGULAR"
      }
      form = {
        displayGraphics = true
        location        = { horizontal = "CENTER", vertical = "CENTER" }
      }
    }

    componentClasses = {
      buttons = { borderRadius = 12 }
      divider = { for mode, c in local.branding_palette : mode => { borderColor = c.edge } }
      focusState = {
        for mode, c in local.branding_palette : mode => { borderColor = c.highlight }
      }
      input = merge({ borderRadius = 12 }, {
        for mode, c in local.branding_palette : mode => {
          defaults         = { backgroundColor = c.background, borderColor = c.muted }
          placeholderColor = c.muted
        }
      })
      inputDescription = { for mode, c in local.branding_palette : mode => { textColor = c.muted } }
      inputLabel       = { for mode, c in local.branding_palette : mode => { textColor = c.body } }
      link = {
        for mode, c in local.branding_palette : mode => {
          defaults = { textColor = c.accent }
          hover    = { textColor = c.warm }
        }
      }
      optionControls = {
        for mode, c in local.branding_palette : mode => {
          defaults = { backgroundColor = c.background, borderColor = c.muted }
          selected = { backgroundColor = c.warm, foregroundColor = c.on_warm }
        }
      }
      statusIndicator = {
        for mode, c in local.branding_palette : mode => {
          error   = { backgroundColor = c.raised, borderColor = c.danger, indicatorColor = c.danger }
          success = { backgroundColor = c.raised, borderColor = c.success, indicatorColor = c.success }
          warning = { backgroundColor = c.raised, borderColor = c.highlight, indicatorColor = c.highlight }
        }
      }
    }

    components = {
      alert = merge({ borderRadius = 12 }, {
        for mode, c in local.branding_palette : mode => {
          error = { backgroundColor = c.raised, borderColor = c.danger }
        }
      })
      favicon = { enabledTypes = ["ICO"] }
      form = merge(
        {
          backgroundImage = { enabled = false }
          borderRadius    = 16
          logo            = { enabled = true, formInclusion = "IN", location = "CENTER", position = "TOP" }
        },
        {
          for mode, c in local.branding_palette : mode => {
            backgroundColor = c.surface
            borderColor     = c.edge
          }
        }
      )
      # A plain page colour instead of Cognito's default picture.
      pageBackground = merge({ image = { enabled = false } }, {
        for mode, c in local.branding_palette : mode => { color = c.background }
      })
      pageText = {
        for mode, c in local.branding_palette : mode => {
          bodyColor        = c.body
          descriptionColor = c.body
          headingColor     = c.heading
        }
      }
      primaryButton = {
        for mode, c in local.branding_palette : mode => {
          defaults = { backgroundColor = c.warm, textColor = c.on_warm }
          hover    = { backgroundColor = c.warm_hover, textColor = c.on_warm }
          active   = { backgroundColor = c.warm_hover, textColor = c.on_warm }
          disabled = { backgroundColor = c.edge, borderColor = c.edge }
        }
      }
      secondaryButton = {
        for mode, c in local.branding_palette : mode => {
          defaults = { backgroundColor = c.surface, borderColor = c.edge, textColor = c.heading }
          hover    = { backgroundColor = c.raised, borderColor = c.highlight, textColor = c.highlight }
          active   = { backgroundColor = c.raised, borderColor = c.highlight, textColor = c.highlight }
        }
      }
    }
  }

  # "DYNAMIC" shows them in both colour modes. No SVG: Cognito validates it
  # against a strict list of elements and rejects the site's files, so the logo
  # is a PNG rendered from frontend/public/logo/color.svg.
  branding_assets = {
    FORM_LOGO   = { path = "${path.module}/assets/logo.png", extension = "PNG" }
    FAVICON_ICO = { path = "${var.brand_assets_dir}/favicon.ico", extension = "ICO" }
  }

  # Every client needs its own style: managed login serves no page without one.
  branded_clients = merge(
    { spa = aws_cognito_user_pool_client.spa.id },
    { for client in aws_cognito_user_pool_client.dev : "dev" => client.id },
  )
}

resource "aws_cognito_managed_login_branding" "this" {
  for_each = local.branded_clients

  user_pool_id = aws_cognito_user_pool.this.id
  client_id    = each.value
  settings     = jsonencode(local.branding_settings)

  dynamic "asset" {
    for_each = local.branding_assets

    content {
      category   = asset.key
      color_mode = "DYNAMIC"
      extension  = asset.value.extension
      bytes      = filebase64(asset.value.path)
    }
  }
}
