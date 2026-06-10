import "dotenv/config";
import app from "./app";
import { startContractListener } from "./services/contractListener";

const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
  console.log(`SwiftRemit API running on port ${PORT}`);
  startContractListener().catch(console.error);
});
