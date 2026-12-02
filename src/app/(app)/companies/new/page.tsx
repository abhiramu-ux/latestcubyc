import { requireRole } from "@/lib/auth";
import { getLists } from "@/lib/data";
import { PageHead } from "@/components/ui";
import { NewCompanyForm } from "./NewCompanyForm";

export const metadata = { title: "Add company" };

export default async function NewCompanyPage() {
  await requireRole("admin", "member");
  const lists = await getLists();
  return (
    <div className="max-w-[640px]">
      <PageHead title="Add company" sub="We'll check it isn't already in the site before saving." />
      <NewCompanyForm
        categories={lists.categories.filter((c) => c.active)}
        tiers={lists.tiers.filter((t) => t.active).map((t) => t.name)}
        dealTypes={lists.dealTypes}
        sources={lists.leadSources}
        keywords={lists.keywords}
      />
    </div>
  );
}
