import axios from "axios";
import {OpenAPI} from "./generated";

OpenAPI.BASE = "";
OpenAPI.WITH_CREDENTIALS = true;

axios.defaults.timeout = Number(import.meta.env.VITE_API_TIMEOUT_MS);
