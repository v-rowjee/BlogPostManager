using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace BlogPostManager.DataAccess.Migrations
{
    /// <summary>
    /// Stores an embedding of each post with pgvector, to find related posts by meaning.
    /// Like SearchVector, the table is not mapped in the EF model.
    /// </summary>
    public partial class AddBlogPostEmbeddings : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                """
                CREATE EXTENSION IF NOT EXISTS vector;

                CREATE TABLE "BlogPostEmbeddings" (
                    "PostId" uuid NOT NULL,
                    "Model" text NOT NULL,
                    "Embedding" vector(768) NOT NULL,
                    CONSTRAINT "PK_BlogPostEmbeddings" PRIMARY KEY ("PostId"),
                    CONSTRAINT "FK_BlogPostEmbeddings_BlogPosts_PostId" FOREIGN KEY ("PostId")
                        REFERENCES "BlogPosts" ("Id") ON DELETE CASCADE
                );
                """);

            // An edited post's embedding is out of date. Deleting it makes the API embed the
            // post again.
            migrationBuilder.Sql(
                """
                CREATE FUNCTION blog_posts_delete_embedding() RETURNS trigger
                LANGUAGE plpgsql AS $$
                BEGIN
                    DELETE FROM "BlogPostEmbeddings" WHERE "PostId" = NEW."Id";
                    RETURN NULL;
                END;
                $$;

                CREATE TRIGGER "TR_BlogPosts_Embedding"
                AFTER UPDATE OF "Title", "Content" ON "BlogPosts"
                FOR EACH ROW WHEN (
                    OLD."Title" IS DISTINCT FROM NEW."Title" OR
                    OLD."Content" IS DISTINCT FROM NEW."Content")
                EXECUTE FUNCTION blog_posts_delete_embedding();
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // The extension is left installed, as it may have existed before this migration.
            migrationBuilder.Sql(
                """
                DROP TRIGGER "TR_BlogPosts_Embedding" ON "BlogPosts";
                DROP FUNCTION blog_posts_delete_embedding();
                DROP TABLE "BlogPostEmbeddings";
                """);
        }
    }
}
