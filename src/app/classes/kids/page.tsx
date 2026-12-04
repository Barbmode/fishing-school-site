import { ClassesList, classesListMetadata } from "@/components/classes-list";

export const metadata = classesListMetadata("kids");

export default function KidsClasses() {
  return <ClassesList view="kids" />;
}
