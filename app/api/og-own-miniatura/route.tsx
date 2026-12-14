import { ImageResponse } from "next/og";

export const runtime = "edge";

const IMG_BASE_URL = process.env.NEXT_PUBLIC_IMG_BASE_URL;
const MAX_NAME_LENGTH = 220;
const MAX_VEHICLE_LENGTH = 220;
const MAX_ADDRESS_LENGTH = 220;

// Função auxiliar para truncar valores
const truncateValue = (value: number) => {
  return value > 99999 ? Math.ceil(value) : value.toFixed(2);
};

function getHoraBrasil() {
  const agora = new Date();

  // Usa Intl.DateTimeFormat - mais confiável que toLocaleString
  const formatter = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });

  const formatado = formatter.format(agora);
  // Resultado: "29/12/2024 14:30:00"

  const [dataParte, horaParte] = formatado.split(" ");
  const [dia, mes, ano] = dataParte.split("/");
  const [hora] = horaParte.split(":");

  return {
    dia: dia.padStart(2, "0"),
    mes: mes.padStart(2, "0"),
    ano: ano.slice(-2),
    hora: hora.padStart(2, "0"),
  };
}

// Função para renderizar as opções de imagem baseadas em financiado e idioma
const getImageSrc = (
  isFinanciado: boolean,
  language: string,
  salesTeam: string,
) => {
  const imgType = isFinanciado ? "2ops" : "3ops";
  const langSuffix = language === "Português" ? "pt" : "es";
  const teamSuffix = salesTeam === "Time Jessica" ? "a" : "b";
  return `${IMG_BASE_URL}proposta-miniatura-${langSuffix}-${imgType}-${teamSuffix}.png`;
};

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    // Obter dados do formulário

    const customerName =
      searchParams.get("customersNames")?.slice(0, MAX_NAME_LENGTH) ||
      "Cliente";
    const vehicles =
      searchParams.get("vehicles")?.slice(0, MAX_VEHICLE_LENGTH) ||
      "Modelo do Carro";
    const address =
      searchParams.get("address")?.slice(0, MAX_ADDRESS_LENGTH) ||
      "Endereço não informado";
    const optionADueToday = searchParams.get("optionADueToday") || "0";
    const optionBDueToday = searchParams.get("optionBDueToday") || "0";
    const optionCDueToday = searchParams.get("optionCDueToday") || "0";
    const optionAMonthly = searchParams.get("optionAMonthly") || "0";
    const optionBMonthly = searchParams.get("optionBMonthly") || "0";
    const optionCMonthly = searchParams.get("optionCMonthly") || "0";
    // Valor à vista de cada opção (inserido manualmente no formulário)
    const optionACashPrice = searchParams.get("optionACashPrice") || "0";
    const optionBCashPrice = searchParams.get("optionBCashPrice") || "0";
    const optionCCashPrice = searchParams.get("optionCCashPrice") || "0";
    const fee = searchParams.get("fee") || "250";
    const numberOfPayments = searchParams.get("paymentOptions") || "6";
    const language = searchParams.get("language") || "Português";
    // O formulário envia "isFinanced" (e não "isFinanciado")
    const isFinanciado = searchParams.get("isFinanced") === "true";

    const backofficerName = searchParams.get("backofficer") || "null";
    const sellerTeamName = searchParams.get("salesTeam") || "null";

    const backofficerNameInitial = backofficerName.slice(0, 2);

    const salesTeamNameInitial = sellerTeamName.charAt(5);

    const { dia, mes, ano, hora } = getHoraBrasil();
    const code =
      backofficerNameInitial + salesTeamNameInitial + dia + mes + ano + hora;

    // Gerar a imagem correta com base no financiamento e idioma
    const imageSrc = getImageSrc(isFinanciado, language, sellerTeamName);

    // const font = await fontData

    return new ImageResponse(
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div tw="flex"></div>

        <img src={imageSrc} width={1920} height={1080} />

        {/* Dados principais */}
        <div tw="flex absolute top-[113] right-[248] w-[40] justify-center items-center">
          <p tw="text-[33px] font-black text-4xl font-bold">
            {parseInt(numberOfPayments) - 1}x
          </p>
        </div>
        <div tw="flex absolute top-70 left-27 w-135 h-28  text-start items-center  overflow-hidden  ">
          <p
            tw={`${customerName.length > 120 ? "text-xl " : customerName.length > 70 ? "text-2xl" : "text-3xl"}  truncate`}
          >
            {customerName}
          </p>
        </div>
        {/* <div tw="absolute top-[113] left-[26] flex overflow-hidden w-[150]">
            <p tw="text-2xl  text-black text-right">
              {vehicles}
            </p>
          </div> */}
        <div tw="flex absolute top-108 left-27 w-135 h-27 text-start items-center  overflow-hidden ">
          <p
            tw={`${vehicles.length > 120 ? "text-xl " : vehicles.length > 70 ? "text-2xl" : "text-3xl"}  truncate`}
          >
            {vehicles}
          </p>
        </div>

        {/* <div tw="flex absolute top-108 left-27 w-[135px] h-[23px] text-start items-center bg-red-500">
            <p tw={`${vehicles.length > 100 ? 'text-xl' : vehicles.length > 70 ? 'text-2xl' : 'text-3xl'}`}>
              {vehicles}
            </p>
          </div> */}

        <div tw="absolute top-[145] left-[26] flex overflow-hidden items-center w-135 h-27">
          <p tw="text-3xl ">{address}</p>
        </div>

        {/* Opção A */}
        <div tw="flex absolute top-[140] right-[192] w-[40] justify-center items-center">
          <p tw="text-[33px] text-5xl font-bold" style={{ fontWeight: 900 }}>
            ${truncateValue(parseFloat(optionADueToday) + parseInt(fee))}
          </p>
        </div>
        <div tw="flex absolute top-[140] right-[122] w-[40] justify-center items-center">
          <p tw="text-[33px] text-5xl font-bold">
            ${truncateValue(parseFloat(optionAMonthly))}
          </p>
        </div>
        <div tw="flex absolute top-[140] right-[51] w-[40] justify-center items-center">
          <p tw="text-[33px] text-5xl font-bold">
            ${truncateValue(parseFloat(optionACashPrice))}
          </p>
        </div>

        {/* Opção B */}
        <div tw="flex absolute top-[178] right-[192] w-[40] justify-center items-center">
          <p tw="text-[33px] text-5xl font-bold">
            ${truncateValue(parseFloat(optionBDueToday) + parseInt(fee))}
          </p>
        </div>
        <div tw="flex absolute top-[178] right-[122] w-[40] justify-center items-center">
          <p tw="text-[33px] text-5xl font-bold">
            ${truncateValue(parseFloat(optionBMonthly))}
          </p>
        </div>
        <div tw="flex absolute top-[178] right-[51] w-[40] justify-center items-center">
          <p tw="text-[33px] text-5xl font-bold">
            ${truncateValue(parseFloat(optionBCashPrice))}
          </p>
        </div>

        {/* Opção C */}
        <div tw="flex absolute top-[216] right-[192] w-[40] justify-center items-center">
          <p tw="text-[33px] text-5xl font-bold">
            ${truncateValue(parseFloat(optionCDueToday) + parseInt(fee))}
          </p>
        </div>
        <div tw="flex absolute top-[216] right-[122] w-[40] justify-center items-center">
          <p tw="text-[33px] text-5xl font-bold">
            ${truncateValue(parseFloat(optionCMonthly))}
          </p>
        </div>
        <div tw="flex absolute top-[216] right-[51] w-[40] justify-center items-center">
          <p tw="text-[33px] text-5xl font-bold">
            ${truncateValue(parseFloat(optionCCashPrice))}
          </p>
        </div>
        <div tw="flex absolute bottom-[0] right-[20] justify-center items-center">
          <p
            tw="text-xl text-white"
            style={{
              textShadow: "0 2px 4px rgba(0,0,0,0.7)",
              color: "#f5f5f5ff",
            }}
          >
            {code}
          </p>
        </div>
      </div>,
      {
        width: 1920,
        height: 1080,
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      },
    );
  } catch (error) {
    console.error("Erro ao gerar a imagem:", error);
    return new Response("Erro ao gerar imagem", { status: 500 });
  }
}
