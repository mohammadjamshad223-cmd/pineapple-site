import { contentRoute } from "@/lib/route-factory";

const r = contentRoute("/areas/");
export const dynamicParams = false;
export const generateStaticParams = r.generateStaticParams;
export const generateMetadata = r.generateMetadata;
export default r.Page;
