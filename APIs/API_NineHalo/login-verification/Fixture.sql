CREATE TABLE usuario(
 id_usuario INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 correo VARCHAR(150) NOT NULL UNIQUE,
 password_hash VARCHAR(255) NOT NULL,
 correo_verificado BOOLEAN NOT NULL DEFAULT FALSE,
 estado VARCHAR(20) NOT NULL DEFAULT 'ACTIVO'
) ENGINE=InnoDB;
CREATE TABLE persona(
 id_usuario INT UNSIGNED PRIMARY KEY,
 identificacion VARCHAR(20) NOT NULL UNIQUE,
 nombre VARCHAR(100), apellidos VARCHAR(100), telefono VARCHAR(20), id_distrito INT
) ENGINE=InnoDB;
CREATE TABLE rol(id_rol INT PRIMARY KEY, codigo VARCHAR(30), activo BOOLEAN) ENGINE=InnoDB;
CREATE TABLE usuario_rol(id_usuario INT UNSIGNED, id_rol INT, PRIMARY KEY(id_usuario,id_rol)) ENGINE=InnoDB;
CREATE TABLE pais(id_pais INT PRIMARY KEY) ENGINE=InnoDB;
CREATE TABLE provincias(id_provincia INT PRIMARY KEY,id_pais INT) ENGINE=InnoDB;
CREATE TABLE cantones(id_canton INT PRIMARY KEY,id_provincia INT) ENGINE=InnoDB;
CREATE TABLE distritos(id_distrito INT PRIMARY KEY,id_canton INT) ENGINE=InnoDB;
INSERT INTO rol VALUES (1,'USUARIO',1);
INSERT INTO pais VALUES (1);
INSERT INTO provincias VALUES (1,1);
INSERT INTO cantones VALUES (1,1);
INSERT INTO distritos VALUES (1,1);
CREATE PROCEDURE sp_registrar_bitacora(IN p_actor INT, IN p_accion VARCHAR(100), IN p_entidad VARCHAR(100))
 DO 0;
CREATE PROCEDURE sp_registrar_intento_login(IN p_id_usuario INT, IN p_exitoso BOOLEAN)
 DO 0;
CREATE PROCEDURE sp_login(IN p_correo VARCHAR(150))
 SELECT * FROM usuario WHERE correo=p_correo;
CREATE PROCEDURE sp_consultar_usuario_id(IN p_id_usuario INT)
 SELECT * FROM usuario WHERE id_usuario=p_id_usuario;
CREATE PROCEDURE sp_consultar_roles_usuario(IN p_id_usuario INT)
 SELECT r.codigo FROM rol r JOIN usuario_rol ur USING(id_rol) WHERE ur.id_usuario=p_id_usuario AND r.activo=1;
