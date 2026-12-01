import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)
const ADMIN_NOTIFICATION_EMAIL = process.env.ADMIN_NOTIFICATION_EMAIL || 'ggmpadmin@gmail.com'

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export async function sendVerificationEmail(email, name, otp, token) {
  const appUrl   = process.env.NEXT_PUBLIC_APP_URL || 'https://ggmp.app'
  const verifyUrl = `${appUrl}/verify?token=${token}`
  await resend.emails.send({
    from:    'GGMP <otp@ggmp.app>',
    to:      email,
    subject: 'Verify your GGMP email',
    html: `
      <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 20px;">
        <img
          src="https://res.cloudinary.com/dapowzg6d/image/upload/v1778816597/Copilot_20260515_104255_a6in1o.png"
          alt="GGMP Logo"
          style="width: 80px; height: 80px; object-fit: contain; margin-bottom: 20px;"
        />
        <h2 style="color: #6235eb; margin-bottom: 8px;">Verify your email</h2>
        <p style="color: #374151; margin-bottom: 20px;">Hi ${name}, welcome to GGMP — Global Gem Marketplace!</p>
        <p style="color: #374151; margin-bottom: 16px;">Tap the button below to verify your email and activate your account:</p>
        <div style="text-align: center; margin: 24px 0;">
          <a href="${verifyUrl}"
             style="display: inline-block; background: #6235eb; color: #ffffff; text-decoration: none;
                    font-weight: 600; font-size: 16px; padding: 14px 32px; border-radius: 12px;">
            Verify my email
          </a>
        </div>
        <p style="color: #6b7280; font-size: 14px; margin-bottom: 8px;">Or enter this code manually:</p>
        <div style="font-size: 32px; font-weight: bold; letter-spacing: 10px;
                    color: #6235eb; padding: 18px; background: #f0eeff;
                    border-radius: 12px; text-align: center; margin: 8px 0 20px;">
          ${otp}
        </div>
        <p style="color: #6b7280; font-size: 14px;">This link and code expire in <strong>1 hour</strong>.</p>
        <p style="color: #9ca3af; font-size: 12px; margin-top: 8px; word-break: break-all;">
          If the button doesn't work, paste this link into your browser:<br />${verifyUrl}
        </p>
        <p style="color: #6b7280; font-size: 14px; margin-top: 12px;">If you didn't sign up for GGMP, you can safely ignore this email.</p>
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
        <p style="color: #9ca3af; font-size: 12px;">GGMP — Global Gem Marketplace</p>
      </div>
    `,
  })
}

export async function sendPasswordResetEmail(email, name, otp) {
  await resend.emails.send({
    from:    'GGMP <resetpassword@ggmp.app>',
    to:      email,
    subject: 'Reset your GGMP password',
    html: `
      <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 20px;">
        <img 
          src="https://res.cloudinary.com/dapowzg6d/image/upload/v1778816597/Copilot_20260515_104255_a6in1o.png"
          alt="GGMP Logo"
          style="width: 80px; height: 80px; object-fit: contain; margin-bottom: 20px;"
        />
        <h2 style="color: #6235eb; margin-bottom: 8px;">Reset your password</h2>
        <p style="color: #374151; margin-bottom: 20px;">Hi ${name}, we received a request to reset your GGMP password.</p>
        <p style="color: #374151; margin-bottom: 12px;">Your password reset code is:</p>
        <div style="font-size: 40px; font-weight: bold; letter-spacing: 12px;
                    color: #6235eb; padding: 24px; background: #f0eeff;
                    border-radius: 12px; text-align: center; margin: 20px 0;">
          ${otp}
        </div>
        <p style="color: #6b7280; font-size: 14px;">This code expires in <strong>10 minutes</strong>.</p>
        <p style="color: #6b7280; font-size: 14px; margin-top: 8px;">
          If you did not request a password reset, you can safely ignore this email. 
          Your password will not be changed.
        </p>
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
        <p style="color: #9ca3af; font-size: 12px;">GGMP — Global Gem Marketplace</p>
      </div>
    `,
  })
}

export async function sendNewListingEmail(listing) {
  const appUrl     = process.env.NEXT_PUBLIC_APP_URL || 'https://ggmp.app'
  const adminUrl   = `${appUrl}/admin`
  const title      = escapeHtml(listing.title)
  const itemCode   = escapeHtml(listing.itemCode || 'N/A')
  const sellerName = escapeHtml(listing.user?.name || 'Unknown seller')
  const sellerMail = escapeHtml(listing.user?.email || 'N/A')
  const gemType    = escapeHtml(listing.gemType)
  const stoneType  = listing.stoneType === 'ROUGH' ? 'Rough' : 'Cut &amp; Polished'
  const carat      = escapeHtml(listing.carat)
  const color      = escapeHtml(listing.color)
  const priceText  = listing.price != null ? `$${Number(listing.price).toLocaleString()}` : 'Price on inquiry'
  const location   = escapeHtml([listing.city, listing.country].filter(Boolean).join(', ') || 'N/A')
  const thumbUrl   = listing.images?.[0]?.imageUrl
  const safeThumb  = thumbUrl && /^https?:\/\//i.test(thumbUrl) ? escapeHtml(thumbUrl) : null
  const cleanTitle = String(listing.title || '').replace(/[\r\n]+/g, ' ').trim()

  const { error } = await resend.emails.send({
    from:    'GGMP <notifications@ggmp.app>',
    to:      ADMIN_NOTIFICATION_EMAIL,
    subject: `New Listing Pending Review${listing.itemCode ? ` [${listing.itemCode}]` : ''}: ${cleanTitle}`,
    html: `
      <div style="font-family: sans-serif; max-width: 540px; margin: 0 auto; padding: 20px; color: #111827;">
        <img
          src="https://res.cloudinary.com/dapowzg6d/image/upload/v1778816597/Copilot_20260515_104255_a6in1o.png"
          alt="GGMP Logo"
          style="width: 72px; height: 72px; object-fit: contain; margin-bottom: 16px;"
        />
        <h2 style="color: #6235eb; margin: 0 0 8px;">New Listing Submitted</h2>
        <p style="color: #374151; margin: 0 0 20px; font-size: 14px;">
          A new gemstone listing has been submitted and is waiting for admin review.
        </p>

        ${safeThumb ? `
          <div style="margin-bottom: 18px;">
            <img
              src="${safeThumb}"
              alt="${title}"
              style="width: 100%; max-height: 240px; object-fit: cover; border-radius: 12px; border: 1px solid #e5e7eb;"
            />
          </div>
        ` : ''}

        <table style="width: 100%; border-collapse: collapse; background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 12px; font-size: 14px;">
          <tr>
            <td style="padding: 10px 14px; color: #6b7280; border-bottom: 1px solid #e5e7eb; width: 36%;">Item Code</td>
            <td style="padding: 10px 14px; font-weight: 600; border-bottom: 1px solid #e5e7eb;">${itemCode}</td>
          </tr>
          <tr>
            <td style="padding: 10px 14px; color: #6b7280; border-bottom: 1px solid #e5e7eb;">Title</td>
            <td style="padding: 10px 14px; font-weight: 600; border-bottom: 1px solid #e5e7eb;">${title}</td>
          </tr>
          <tr>
            <td style="padding: 10px 14px; color: #6b7280; border-bottom: 1px solid #e5e7eb;">Gem / Type</td>
            <td style="padding: 10px 14px; border-bottom: 1px solid #e5e7eb;">${gemType} (${stoneType})</td>
          </tr>
          <tr>
            <td style="padding: 10px 14px; color: #6b7280; border-bottom: 1px solid #e5e7eb;">Weight &amp; Color</td>
            <td style="padding: 10px 14px; border-bottom: 1px solid #e5e7eb;">${carat} ct · ${color}</td>
          </tr>
          <tr>
            <td style="padding: 10px 14px; color: #6b7280; border-bottom: 1px solid #e5e7eb;">Price</td>
            <td style="padding: 10px 14px; font-weight: 600; border-bottom: 1px solid #e5e7eb;">${escapeHtml(priceText)}</td>
          </tr>
          <tr>
            <td style="padding: 10px 14px; color: #6b7280; border-bottom: 1px solid #e5e7eb;">Location</td>
            <td style="padding: 10px 14px; border-bottom: 1px solid #e5e7eb;">${location}</td>
          </tr>
          <tr>
            <td style="padding: 10px 14px; color: #6b7280;">Seller</td>
            <td style="padding: 10px 14px;">${sellerName} (${sellerMail})</td>
          </tr>
        </table>

        <div style="text-align: center; margin: 24px 0;">
          <a href="${adminUrl}"
             style="display: inline-block; background: #6235eb; color: #ffffff; text-decoration: none;
                    font-weight: 600; font-size: 15px; padding: 12px 28px; border-radius: 10px;">
            Review in Admin Panel
          </a>
        </div>

        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
        <p style="color: #9ca3af; font-size: 12px;">GGMP — Global Gem Marketplace</p>
      </div>
    `,
  })

  if (error) {
    throw new Error(error.message || 'Resend API error')
  }
}
