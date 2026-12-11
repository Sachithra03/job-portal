import { configureStore } from "@reduxjs/toolkit";
import authReducer from "@/features/auth/authSlice";
import jobsReducer from "@/features/jobs/jobSlice";
import applicationsReducer from "@/features/applications/applicationSlice";
import dashboardReducer from "@/features/dashboard/dashboardSlice";

//Create Redux Store
export const makeStore = () => {
    return configureStore({
        reducer: {
            auth: authReducer,
            jobs: jobsReducer,
            applications: applicationsReducer,
            dashboard: dashboardReducer,
        },
    });
};

//Type definitions
export type AppStore = ReturnType<typeof makeStore>;

export type RootState = ReturnType<AppStore["getState"]>;

export type AppDispatch = AppStore["dispatch"];
