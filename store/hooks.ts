
import {
  useDispatch,
  useSelector,
  type TypedUseSelectorHook,
} from "react-redux";

import type { AppDispatch, RootState } from "./index";

// Typed Dispatch Hook
export const useAppDispatch: () => AppDispatch = useDispatch;

// Typed Selector Hook
export const useAppSelector: TypedUseSelectorHook<RootState> =
  useSelector;
