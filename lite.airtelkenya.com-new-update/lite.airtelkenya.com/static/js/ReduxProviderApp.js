// ReduxProviderApp.js
import { Provider } from "react-redux";
import { ToastContainer } from "react-toastify";
import { store } from "./Redux";
import AppRoutes from "./routes/routes";
import HomeLayout from "./layout/HomeLayout";

export default function ReduxProviderApp() {
  return (
    <Provider store={store}>
      <HomeLayout>
        <ToastContainer theme="dark" />
        <AppRoutes />
      </HomeLayout>
    </Provider>
  );
}
