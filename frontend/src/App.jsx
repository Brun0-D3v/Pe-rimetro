import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import Landing from "./pages/Landing";
import Avaliacao from "./pages/Avaliacao";
import Dashboard from "./pages/Dashboard";
import Mapa from "./pages/Mapa";
import Ocorrencia from "./pages/Ocorrencia";
import Login from "./pages/Login";
import Cadastro from "./pages/Cadastro";
import Moderacao from "./pages/Moderacao";
import Perfil from "./pages/Perfil";
import RotaProtegida from "./components/RotaProtegida";

// Um único Layout para todas as páginas internas: a navbar não remonta e só o conteúdo transiciona.
export function RotasDoApp() {
  return (
    <Routes>
      <Route index element={<Landing />} />
      <Route element={<Layout />}>
        <Route path="app" element={<Mapa />} />
        <Route path="app/avaliacao" element={<Avaliacao />} />
        <Route path="app/ocorrencia" element={<Ocorrencia />} />
        <Route path="entrar" element={<Login />} />
        <Route path="cadastrar" element={<Cadastro />} />
        <Route element={<RotaProtegida />}>
          <Route path="app/perfil" element={<Perfil />} />
          <Route path="app/dashboard" element={<Dashboard />} />
          <Route element={<RotaProtegida apenasAdmin />}>
            <Route path="app/moderacao" element={<Moderacao />} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <RotasDoApp />
    </BrowserRouter>
  );
}
