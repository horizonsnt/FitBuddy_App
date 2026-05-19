import { format } from "date-fns";

export const getTodayStr = () => format(new Date(), "yyyy-MM-dd");
export const formatDateStr = (dateStr: string) => format(new Date(dateStr), "MMM d, yyyy");
