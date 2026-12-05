import { MigrationInterface, QueryRunner } from "typeorm";

export class RequireWorkshopOrganizer1796468191679 implements MigrationInterface {
    name = 'RequireWorkshopOrganizer1796468191679'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "workshops" DROP CONSTRAINT "FK_workshops_organizer"`);
        await queryRunner.query(`ALTER TABLE "workshops" ALTER COLUMN "organizerId" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "workshops" ADD CONSTRAINT "FK_workshops_organizer" FOREIGN KEY ("organizerId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "workshops" DROP CONSTRAINT "FK_workshops_organizer"`);
        await queryRunner.query(`ALTER TABLE "workshops" ALTER COLUMN "organizerId" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "workshops" ADD CONSTRAINT "FK_workshops_organizer" FOREIGN KEY ("organizerId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
    }

}
