import { Button } from "antd";
import { useState } from "react";
import { Wallet } from "lucide-react";
import DebtManagerDrawer from "./DebtManagerDrawer";

export default function WalletSummaryCard({ label, balance, userId }) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <>
      <article className="package-summary-card">
        <div className="package-summary-copy">
          <span className="package-summary-label">{label}</span>
          <strong className="package-summary-value">{balance}</strong>
          <Button
            className="package-wallet-manage-button"
            type="link"
            size="small"
            onClick={() => setDrawerOpen(true)}
          >
            Quản lý nợ
          </Button>
        </div>
        <span className="package-summary-icon package-summary-icon--green">
          <Wallet size={18} aria-hidden="true" />
        </span>
      </article>
      <DebtManagerDrawer
        userId={userId}
        open={drawerOpen}
        balance={balance}
        onClose={() => setDrawerOpen(false)}
      />
    </>
  );
}
