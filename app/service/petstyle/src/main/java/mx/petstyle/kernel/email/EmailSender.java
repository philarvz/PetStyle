package mx.petstyle.kernel.email;

public interface EmailSender {

    /**
     * Despacha el correo. Se espera que las fallas se registren pero
     * no interrumpan el caso de uso (dar de alta un empleado o pedir
     * un reset); por eso el metodo es void y no lanza checked.
     */
    void send(EmailMessage message);
}
