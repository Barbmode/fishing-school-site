import { ClassesList, classesListMetadata } from "@/components/classes-list";

export const metadata = classesListMetadata("adults");

export default function AdultClasses() {
  return <ClassesList view="adults" />;
}
