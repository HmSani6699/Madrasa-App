import { ShoppingBag } from "lucide-react";
import BoardingPageHeader from "./BoardingPageHeader";
import BazarExpenseTab from "./BazarExpenseTab";

const BazarExpensePage = () => {
  return (
    <div className="space-y-4 sm:space-y-5 font-bangla animate-in fade-in duration-300 pb-10">
      <BoardingPageHeader
        title="বোর্ডিং বাজার ও খরচ ব্যবস্থাপনা"

        icon={ShoppingBag}
      />
      <BazarExpenseTab />
    </div>
  );
};

export default BazarExpensePage;
