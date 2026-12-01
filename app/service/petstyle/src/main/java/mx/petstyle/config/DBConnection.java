package mx.petstyle.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

import javax.sql.DataSource;

/**
 * Datasource con el patron de pmng, apuntando a MySQL 8
 * (clausula [4] del integrador).
 */
@Configuration
public class DBConnection {

    @Value("${db.host}")
    private String dbHost;

    @Value("${db.port}")
    private String dbPort;

    @Value("${db.name}")
    private String dbName;

    @Value("${db.user}")
    private String dbUser;

    @Value("${db.pass}")
    private String dbPass;

    @Bean
    DataSource getConnection() {
        DriverManagerDataSource src = new DriverManagerDataSource();
        src.setUrl(String.format(
                "jdbc:mysql://%s:%s/%s?useSSL=false&serverTimezone=America/Mexico_City&allowPublicKeyRetrieval=true&createDatabaseIfNotExist=true",
                dbHost, dbPort, dbName));
        src.setDriverClassName("com.mysql.cj.jdbc.Driver");
        src.setUsername(dbUser);
        src.setPassword(dbPass);
        return src;
    }
}
