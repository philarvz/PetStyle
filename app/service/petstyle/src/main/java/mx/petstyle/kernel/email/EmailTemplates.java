package mx.petstyle.kernel.email;

/**
 * Plantillas HTML coordinadas con el design system KoraPet Suite.
 * Todo inline (correos rechazan CSS externo). Se escriben como strings
 * triple-quoted para que sean legibles.
 */
public final class EmailTemplates {

    private EmailTemplates() {}

    private static final String BRAND_PRIMARY = "#FF6B6B";
    private static final String BRAND_PRIMARY_CONTAINER = "#FFEDEB";
    private static final String BRAND_SECONDARY_CONTAINER = "#FFF0D6";
    private static final String BRAND_PINK_CONTAINER = "#FFEFF5";
    private static final String BRAND_INK = "#343047";
    private static final String BRAND_INK_MUTED = "#6E6876";
    private static final String BRAND_BORDER = "#EDE0DB";
    private static final String BRAND_SURFACE = "#FFFDF9";

    public static String welcomeBody(String employeeName, String email, String tempPassword, String roleLabel) {
        String intro = "Hola " + escape(employeeName) + ", te damos la bienvenida al equipo de PetStyle.";
        String roleLine = "Tu rol en el sistema: " + escape(roleLabel) + ".";
        String content = """
                <p style="margin: 0 0 16px 0; font-size: 16px; line-height: 1.6; color: %s;">
                    %s
                </p>
                <p style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.5; color: %s;">
                    %s Estas son las credenciales con las que podrás iniciar sesión por primera vez.
                </p>
                <div style="background: %s; border: 1px solid %s; border-radius: 16px; padding: 24px; margin-bottom: 24px;">
                    <div style="font-size: 11px; font-weight: 700; letter-spacing: 1.2px; color: %s; text-transform: uppercase; margin-bottom: 12px;">
                        Credenciales de acceso
                    </div>
                    <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0" style="font-size: 15px; color: %s;">
                        <tr>
                            <td style="padding: 6px 0; width: 120px; color: %s;">Correo</td>
                            <td style="padding: 6px 0; font-weight: 600;">%s</td>
                        </tr>
                        <tr>
                            <td style="padding: 6px 0; color: %s;">Contraseña</td>
                            <td style="padding: 6px 0; font-family: 'Courier New', monospace; font-weight: 700; color: %s;">%s</td>
                        </tr>
                    </table>
                </div>
                <p style="margin: 0 0 16px 0; font-size: 14px; line-height: 1.6; color: %s;">
                    <strong style="color: %s;">Importante:</strong> al iniciar sesión por primera vez te pediremos cambiar esta contraseña. Elige una que recuerdes bien, porque será la única oportunidad de establecerla desde ese flujo. Después podrás restablecerla con la opción <em>¿Olvidaste tu contraseña?</em> del login.
                </p>
                """.formatted(
                BRAND_INK, intro,
                BRAND_INK_MUTED, roleLine,
                BRAND_PRIMARY_CONTAINER, BRAND_BORDER,
                BRAND_INK_MUTED,
                BRAND_INK,
                BRAND_INK_MUTED, escape(email),
                BRAND_INK_MUTED, BRAND_PRIMARY, escape(tempPassword),
                BRAND_INK_MUTED, BRAND_INK
        );
        return wrap("Bienvenida a PetStyle", content);
    }

    public static String resetCodeBody(String name, String code) {
        String intro = "Hola " + escape(name) + ", recibimos una solicitud para restablecer tu contraseña.";
        String content = """
                <p style="margin: 0 0 16px 0; font-size: 16px; line-height: 1.6; color: %s;">
                    %s
                </p>
                <p style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.5; color: %s;">
                    Ingresa el siguiente código de verificación en la pantalla que te pidió iniciar el restablecimiento. El código expira en 15 minutos.
                </p>
                <div style="background: %s; border: 1px solid %s; border-radius: 20px; padding: 28px; text-align: center; margin-bottom: 28px;">
                    <div style="font-size: 11px; font-weight: 700; letter-spacing: 1.2px; color: %s; text-transform: uppercase; margin-bottom: 12px;">
                        Tu código
                    </div>
                    <div style="font-family: 'Courier New', monospace; font-size: 40px; letter-spacing: 12px; font-weight: 700; color: %s;">
                        %s
                    </div>
                </div>
                <p style="margin: 0; font-size: 14px; line-height: 1.6; color: %s;">
                    Si no solicitaste este cambio, ignora este correo y tu contraseña seguirá intacta.
                </p>
                """.formatted(
                BRAND_INK, intro,
                BRAND_INK_MUTED,
                BRAND_PINK_CONTAINER, BRAND_BORDER,
                BRAND_INK_MUTED,
                BRAND_PRIMARY, escape(code),
                BRAND_INK_MUTED
        );
        return wrap("Código de verificación · PetStyle", content);
    }

    private static String wrap(String title, String content) {
        return """
                <!DOCTYPE html>
                <html lang="es">
                <head>
                    <meta charset="UTF-8">
                    <meta name="viewport" content="width=device-width, initial-scale=1.0">
                    <title>%s</title>
                </head>
                <body style="margin: 0; padding: 0; background-color: #F9F7FF; font-family: 'Instrument Sans', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
                    <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0" style="background-color: #F9F7FF; padding: 32px 16px;">
                        <tr>
                            <td align="center">
                                <table role="presentation" width="580" cellpadding="0" cellspacing="0" border="0" style="max-width: 580px; width: 100%%; background: %s; border-radius: 24px; border: 1px solid %s; overflow: hidden;">
                                    <tr>
                                        <td style="background: linear-gradient(135deg, %s 0%%, %s 100%%); padding: 28px 32px; border-bottom: 1px solid %s;">
                                            <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                                                <tr>
                                                    <td style="padding-right: 12px; vertical-align: middle;">
                                                        <div style="width: 48px; height: 48px; border-radius: 50%%; background: #FFFFFF; color: %s; text-align: center; line-height: 48px; font-family: 'Georgia', serif; font-weight: 700; font-size: 22px;">
                                                            ✂
                                                        </div>
                                                    </td>
                                                    <td style="vertical-align: middle;">
                                                        <div style="font-family: 'Georgia', serif; font-size: 22px; color: %s; font-weight: 700; line-height: 1.1;">PetStyle</div>
                                                        <div style="font-size: 12px; color: %s;">Estética &amp; spa de Pet Universe</div>
                                                    </td>
                                                </tr>
                                            </table>
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 32px;">
                                            %s
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style="padding: 20px 32px; border-top: 1px solid %s; font-size: 12px; color: %s; text-align: center;">
                                            PetStyle · Pet Universe · Este es un correo automático.
                                        </td>
                                    </tr>
                                </table>
                            </td>
                        </tr>
                    </table>
                </body>
                </html>
                """.formatted(
                escape(title),
                BRAND_SURFACE, BRAND_BORDER,
                BRAND_PRIMARY_CONTAINER, BRAND_SECONDARY_CONTAINER, BRAND_BORDER,
                BRAND_PRIMARY,
                BRAND_INK,
                BRAND_INK_MUTED,
                content,
                BRAND_BORDER, BRAND_INK_MUTED
        );
    }

    private static String escape(String raw) {
        if (raw == null) return "";
        return raw.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;");
    }
}
