ALTER TABLE `Acervo`
  ADD COLUMN `csvId` CHAR(64) NULL,
  ADD COLUMN `dimensoesTexto` TEXT NULL,
  ADD COLUMN `responsavel` TEXT NULL,
  ADD COLUMN `origemTexto` TEXT NULL,
  ADD COLUMN `outrasFontes` TEXT NULL,
  MODIFY COLUMN `material` TEXT NULL,
  MODIFY COLUMN `tecnica` TEXT NULL,
  ADD UNIQUE INDEX `Acervo_csvId_key` (`csvId`);
