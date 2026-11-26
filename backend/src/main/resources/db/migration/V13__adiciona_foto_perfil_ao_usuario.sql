-- Nome (UUID + extensão) do arquivo da foto de perfil no armazenamento; nulo = sem foto.
ALTER TABLE usuario ADD COLUMN foto_arquivo VARCHAR(80) UNIQUE;
