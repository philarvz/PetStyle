package mx.petstyle.kernel;

import org.springframework.http.HttpStatus;

/**
 * Envoltorio estandar de respuesta de la API (mismo contrato que pmng).
 */
public class ApiResponse {

    private String message;
    private Object data;
    private boolean error;
    private HttpStatus status;

    public ApiResponse() {
    }

    public ApiResponse(String message, Object data, boolean error, HttpStatus status) {
        this.message = message;
        this.data = data;
        this.error = error;
        this.status = status;
    }

    public static ApiResponse ok(String message, Object data) {
        return new ApiResponse(message, data, false, HttpStatus.OK);
    }

    public static ApiResponse created(String message, Object data) {
        return new ApiResponse(message, data, false, HttpStatus.CREATED);
    }

    public static ApiResponse error(String message, HttpStatus status) {
        return new ApiResponse(message, null, true, status);
    }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }

    public Object getData() { return data; }
    public void setData(Object data) { this.data = data; }

    public boolean isError() { return error; }
    public void setError(boolean error) { this.error = error; }

    public HttpStatus getStatus() { return status; }
    public void setStatus(HttpStatus status) { this.status = status; }
}
