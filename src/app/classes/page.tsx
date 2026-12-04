import { ClassesList, classesListMetadata } from "@/components/classes-list";

export const metadata = classesListMetadata("everyone");

export default function AllClasses() {
  return <ClassesList view="everyone" />;
}
