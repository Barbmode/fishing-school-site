import { ClassesList, classesListMetadata } from "@/components/classes-list";

export const metadata = classesListMetadata("families");

export default function FamilyClasses() {
  return <ClassesList view="families" />;
}
