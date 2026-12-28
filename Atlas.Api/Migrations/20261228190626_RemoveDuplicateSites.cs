using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Atlas.Api.Migrations
{
    /// <summary>
    /// Data-only migration: removes the duplicated Arcy-sur-Cure and Swan Point rows
    /// and renumbers existing sites so that their Ids match sites.json.
    /// Does nothing on an empty database.
    /// </summary>
    public partial class RemoveDuplicateSites : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Site Ids change below, so the foreign key is recreated afterwards.
            migrationBuilder.DropForeignKey(
                name: "FK_Artifacts_Site_SiteId",
                table: "Artifacts");

            // Keep one row per duplicated site, preferring the one that has an image.
            migrationBuilder.Sql("""
                CREATE TEMP TABLE duplicate_sites ON COMMIT DROP AS
                SELECT old_id, keep_id
                FROM (
                    SELECT "Id" AS old_id,
                           first_value("Id") OVER (
                               PARTITION BY "Name"
                               ORDER BY (coalesce("ImageUrl", '') = ''), "Id") AS keep_id
                    FROM "Site"
                    WHERE "Name" IN ('Arcy-sur-Cure (Grande Grotte)', 'Swan Point (CZ4b / Shaw Creek Flats)')
                ) ranked
                WHERE old_id <> keep_id;

                UPDATE "Artifacts" a SET "SiteId" = d.keep_id
                FROM duplicate_sites d WHERE a."SiteId" = d.old_id;

                DELETE FROM "Site" s USING duplicate_sites d WHERE s."Id" = d.old_id;
                """);

            // Target Ids from sites.json. "n" tells apart distinct sites that share a name.
            // Sites that are not in the JSON are moved after the last seeded Id.
            migrationBuilder.Sql("""
                CREATE TEMP TABLE site_ids ON COMMIT DROP AS
                WITH target (id, n, name) AS (VALUES
                    (1, 1, 'Koobi Fora'),
                    (2, 1, 'Ubeidiya'),
                    (3, 1, 'Dmanisi'),
                    (4, 1, 'Mojokerto'),
                    (5, 1, 'Ternifine'),
                    (6, 1, 'Buia'),
                    (7, 1, 'Bouri'),
                    (8, 1, 'Mauer'),
                    (9, 1, 'Yunxian'),
                    (10, 1, 'Lantian'),
                    (11, 1, 'Peking Man (Zhoukoudian)'),
                    (12, 1, 'Sangiran'),
                    (13, 1, 'Trinil'),
                    (14, 1, 'Olorgesailie'),
                    (15, 1, 'Konso'),
                    (16, 1, 'Gran Dolina'),
                    (17, 1, 'Happisburgh'),
                    (18, 1, 'Tautavel'),
                    (19, 1, 'Ceprano'),
                    (20, 1, 'Bodo'),
                    (21, 1, 'Ndutu'),
                    (22, 1, 'Longtandong'),
                    (23, 1, 'Florisbad'),
                    (24, 1, 'Kabwe'),
                    (25, 1, 'Penghu Channel'),
                    (26, 1, 'Dali'),
                    (27, 1, 'Jinniushan'),
                    (28, 1, 'Zuttiyeh Cave'),
                    (29, 1, 'Petralona Cave'),
                    (30, 1, 'Vertesszollos'),
                    (31, 1, 'Steinheim an der Murr'),
                    (32, 1, 'Swanscombe'),
                    (33, 1, 'Boxgrove'),
                    (34, 1, 'Sima de los Huesos'),
                    (35, 1, 'Klasies River Caves'),
                    (36, 1, 'Elandsfontein'),
                    (37, 1, 'Omo Kibish'),
                    (38, 1, 'Herto Bouri'),
                    (39, 1, 'Jebel Irhoud'),
                    (40, 1, 'Hathnora'),
                    (41, 1, 'Maba'),
                    (42, 1, 'Teshik-Tash'),
                    (43, 1, 'Tabun Cave'),
                    (44, 1, 'Karain Cave'),
                    (45, 1, 'Saccopastore'),
                    (46, 1, 'Biache-Saint-Vaast'),
                    (47, 1, 'Krapina'),
                    (48, 1, 'Blombos Cave'),
                    (49, 2, 'Elandsfontein'),
                    (50, 1, 'Liang Bua'),
                    (51, 1, 'Dederiyeh Cave'),
                    (52, 1, 'Skhul Cave'),
                    (53, 1, 'Qafzeh Cave'),
                    (54, 1, 'Gánovce'),
                    (55, 1, 'La Quina'),
                    (56, 1, 'Denisova Cave'),
                    (57, 1, 'Kebara Cave'),
                    (58, 1, 'Amud Cave'),
                    (59, 1, 'Shanidar Cave'),
                    (60, 1, 'Lynford'),
                    (61, 1, 'Engis'),
                    (62, 1, 'Spy'),
                    (63, 1, 'La Ferrassie'),
                    (64, 1, 'Banyoles'),
                    (65, 1, 'Gibraltar (Forbes'' Quarry)'),
                    (66, 1, 'El Castillo Cave'),
                    (67, 1, 'Le Moustier'),
                    (68, 1, 'Grotte du Renne'),
                    (69, 1, 'Neanderthal 1 (Feldhofer Cave)'),
                    (70, 1, 'La Chapelle-aux-Saints (Bouffia Bonneval)'),
                    (71, 1, 'Hohle Fels Cave'),
                    (72, 1, 'Hohlenstein-Stadel'),
                    (73, 1, 'Grotta del Cavallo'),
                    (74, 1, 'Divje Babe I Cave'),
                    (75, 1, 'Vindija Cave'),
                    (76, 1, 'Ksar Akil'),
                    (77, 1, 'Kostenki 14 (Markina Gora)'),
                    (78, 1, 'Tolbaga'),
                    (79, 1, 'Tianyuan Cave (Tianyuan 1)'),
                    (80, 1, 'Niah Cave (Deep Skull)'),
                    (81, 1, 'Maros Caves (Maros-Pangkep Karst)'),
                    (82, 1, 'Lake Mungo (Mungo Man / LM3)'),
                    (83, 1, 'Zafarraya Cave (Boquete de Zafarraya)'),
                    (84, 1, 'Abri de Cro-Magnon (Cro-Magnon 1)'),
                    (85, 1, 'Arcy-sur-Cure (Grande Grotte)'),
                    (86, 1, 'Saint-Césaire (La Roche à Pierrot)'),
                    (87, 1, 'Paviland Cave (Red Lady of Paviland)'),
                    (88, 1, 'Chauvet Cave (Grotte Chauvet-Pont-d''Arc)'),
                    (89, 1, 'Willendorf II (Venus of Willendorf)'),
                    (90, 1, 'Vogelherd Cave (Vogelherdhöhle)'),
                    (91, 1, 'Peștera cu Oase (Oase 1 & 2)'),
                    (92, 1, 'Cioclovina Cave (Cioclovina 1)'),
                    (93, 1, 'Mladeč Caves (Mladeč 1, 2 & 5)'),
                    (94, 1, 'Mezmaiskaya Cave'),
                    (95, 1, 'Okladnikov Cave (Sibiryachikha)'),
                    (96, 1, 'Bhimbetka Rock Shelters'),
                    (97, 1, 'Zhoukoudian Upper Cave (UC 101)'),
                    (98, 1, 'Abrigo do Lagar Velho (Lagar Velho 1 / Lapedo Child)'),
                    (99, 1, 'Altamira Cave (Cueva de Altamira)'),
                    (100, 1, 'Abri de la Madeleine'),
                    (101, 1, 'Dolní Věstonice I (Venus of Dolní Věstonice)'),
                    (102, 1, 'Pech Merle Cave (Grotte du Pech Merle)'),
                    (103, 1, 'Grotte des Rideaux (Venus of Lespugue)'),
                    (104, 1, 'Kow Swamp (Kow Swamp 1)'),
                    (105, 1, 'Wajak Cave (Wadjak 1 & 2)'),
                    (106, 1, 'Mal''ta (Mal''ta–Buret'' / MA-1)'),
                    (107, 1, 'Yana Rhinoceros Horn Site (Yana RHS)'),
                    (108, 1, 'Bluefish Caves (Sriijàanjik Ch''à''an)'),
                    (109, 1, 'Niaux Cave (Grotte de Niaux)'),
                    (110, 1, 'La Covaciella Cave (Cueva de la Covaciella)'),
                    (111, 1, 'Lascaux Cave (Grotte de Lascaux)'),
                    (112, 1, 'Studenoe-2'),
                    (113, 1, 'Maludong (Red Deer Cave People)'),
                    (114, 1, 'Minatogawa Fissure (Minatogawa 1 / Minatogawa Man)'),
                    (115, 1, 'Kimberley / Mitchell River (Bradshaw Boat / Gwion Gwion)'),
                    (116, 1, 'Keilor (Murrup Tamboore / Keilor Cranium)'),
                    (117, 1, 'Swan Point (CZ4b / Shaw Creek Flats)'),
                    (118, 1, 'Fort Rock Cave (35LK1)'),
                    (119, 1, 'Paisley Caves (Paisley Five Mile Point Caves)'),
                    (120, 1, 'Anzick Site (Anzick-1)'),
                    (121, 1, 'Lovewell Mammoth Site (14JW306)'),
                    (122, 1, 'Blackwater Draw Locality No. 1 (Clovis Type Site)'),
                    (123, 1, 'Cactus Hill (44SX202)'),
                    (124, 1, 'Peers Cave (Fish Hoek Man / Skildergat)'),
                    (125, 1, 'Gua Tewet'),
                    (126, 1, 'Mesa Site (KIR-102 / Iteriak Creek)'),
                    (127, 1, 'Arlington Springs Site (Arlington Springs Man / Woman, CA-SRI-173)'),
                    (128, 1, 'Gault Site (41BL323)'),
                    (129, 1, 'Peñón de los Baños (Peñón Woman / Peñón III)'),
                    (130, 1, 'Hoyo Negro (Naia / Sac Actun)'),
                    (131, 1, 'Taima-Taima'),
                    (132, 1, 'Quebrada Jaguay (QJ-280)'),
                    (133, 1, 'Quebrada Maní (QM12)'),
                    (134, 1, 'Monte Verde (Monte Verde II / Chinchihuapi)'),
                    (135, 1, 'Cueva de las Manos (Río Pinturas)'),
                    (136, 1, 'Piedra Museo (AEP-1)'),
                    (137, 1, 'Fell''s Cave (Cueva Fell)'),
                    (138, 1, 'Fertile Crescent (Neolithic Revolution / Early Agriculture)'),
                    (139, 1, 'Yangtze & Yellow River Basins (Early Agriculture in China)'),
                    (140, 1, 'New Guinea Highlands (Kuk Swamp / Early Agriculture)'),
                    (141, 1, 'Nenana Complex (Dry Creek / Moose Creek)'),
                    (142, 1, 'Kennewick Man (The Ancient One)'),
                    (143, 1, 'Buhl Woman (Buhl Burial, 10TF1019)'),
                    (144, 1, 'Spirit Cave Man (Spirit Cave Mummy, 26CH1)'),
                    (145, 1, 'Agate Basin Site (48NO201 / Agate Basin Horizon)'),
                    (146, 1, 'Mujer de Las Palmas (Woman of Las Palmas)'),
                    (147, 1, 'Sumidouro Cave (Gruta do Sumidouro / Lagoa Santa)'),
                    (148, 1, 'Luzia Woman (Lapa Vermelha IV)'),
                    (149, 1, 'Hemudu (Hemudu Culture)'),
                    (150, 1, 'Tell Brak (Ancient Nagar)'),
                    (151, 1, 'Çatalhöyük (Çatalhöyük East Mound)'),
                    (152, 1, 'Wadi Sura (Cave of Swimmers / Cave of Beasts)'),
                    (153, 1, 'Tadrart Acacus (Rock-Art Sites of Tadrart Acacus)'),
                    (154, 1, 'Tassili n''Ajjer'),
                    (155, 1, 'Djelfa (Saharan Atlas Rock Art / Ain Naga / Zaccar)'),
                    (156, 1, 'Ancient Peru (Caral-Supe & Central Andean Civilizations)'),
                    (157, 1, 'Mesoamerican Civilization (Olmec / Maya / Teotihuacan / Aztec)'),
                    (158, 1, 'Ancient China (Erlitou / Shang / Zhou / Qin–Han)'),
                    (159, 1, 'Indus Valley Civilization (Harappan Civilization)'),
                    (160, 1, 'Ancient Mesopotamian Civilization (Sumer / Akkad / Babylon / Assyria)'),
                    (161, 1, 'Ancient Aegean Civilization (Cycladic / Minoan / Mycenaean)'),
                    (162, 1, 'Ancient Egypt (Predynastic / Old, Middle & New Kingdoms)')
                ),
                current_sites AS (
                    SELECT "Id" AS old_id, "Name" AS name,
                           row_number() OVER (PARTITION BY "Name" ORDER BY "Id") AS n
                    FROM "Site"
                )
                SELECT c.old_id,
                       coalesce(t.id, (SELECT max(id) FROM target)
                           + row_number() OVER (PARTITION BY t.id IS NULL ORDER BY c.old_id))::int AS new_id
                FROM current_sites c
                LEFT JOIN target t ON t.name = c.name AND t.n = c.n;

                -- Two steps through negative Ids to avoid primary key collisions.
                UPDATE "Site" s SET "Id" = -m.new_id FROM site_ids m WHERE s."Id" = m.old_id;
                UPDATE "Site" SET "Id" = -"Id";
                UPDATE "Artifacts" a SET "SiteId" = m.new_id FROM site_ids m WHERE a."SiteId" = m.old_id;

                SELECT setval(pg_get_serial_sequence('"Site"', 'Id'),
                              coalesce((SELECT max("Id") FROM "Site"), 0) + 1, false);
                """);

            migrationBuilder.AddForeignKey(
                name: "FK_Artifacts_Site_SiteId",
                table: "Artifacts",
                column: "SiteId",
                principalTable: "Site",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Data cleanup only: the duplicates are intentionally not restored.
        }
    }
}