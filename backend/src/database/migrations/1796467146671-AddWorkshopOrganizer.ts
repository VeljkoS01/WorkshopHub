import { MigrationInterface, QueryRunner } from "typeorm";

export class AddWorkshopOrganizer1796467146671 implements MigrationInterface {
    name = 'AddWorkshopOrganizer1796467146671'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "workshops" ADD "organizerId" integer`);
        await queryRunner.query(`CREATE INDEX "IDX_workshops_organizer" ON "workshops"  ("organizerId") `);
        await queryRunner.query(`ALTER TABLE "workshops" ADD CONSTRAINT "FK_workshops_organizer" FOREIGN KEY ("organizerId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "workshops" DROP CONSTRAINT "FK_workshops_organizer"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_workshops_organizer"`);
        await queryRunner.query(`ALTER TABLE "workshops" DROP COLUMN "organizerId"`);
    }

}
