import React from 'react';
import { Helmet } from "react-helmet";
import { airtelLiteIcn } from "../../config/icons";
import { capitalizeFirstLetter } from '../../utils/commonUtils';
import { OPCO_MAPPING } from '../../data/constants';
import { GLOBAL } from '../../data/globals';
import { useSelector } from 'react-redux';
import { RootState } from '../../Redux';


export default function SEOComponent() {
  const OPCO = (process.env.REACT_APP_OPCO ?? "") as keyof typeof OPCO_MAPPING;
  const OPCO_NAME = capitalizeFirstLetter(OPCO_MAPPING[OPCO]);
  const { seoConfig } = useSelector((state: RootState) => state.config.launchConfig);
  return (
    <Helmet>
      <title>{`${GLOBAL.Airtel_Lite} | ${OPCO_NAME}`}</title>
      <meta name="description" content={`${GLOBAL.Airtel_Lite} ${seoConfig?.description}`} />
      <meta name="keywords" content={`${GLOBAL.Airtel_Lite} ${OPCO_NAME} ${seoConfig?.keywords}`} />
      <meta name="author" content={`${GLOBAL.Airtel_Lite} Team`} />
      <meta property="og:title" content={`${GLOBAL.Airtel_Lite} | ${OPCO_NAME}`} />
      <meta property="og:description" content={`${GLOBAL.Airtel_Lite} ${seoConfig?.keywords}`} />
      <meta property="og:type" content="website" />
      <meta property="og:url" content={window.location.href} />
      <meta property="og:image" content={airtelLiteIcn} />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={`${GLOBAL.Airtel_Lite} | ${OPCO_NAME}`} />
      <meta name="twitter:description" content={`${GLOBAL.Airtel_Lite} ${seoConfig?.keywords}`} />
      <meta name="twitter:image" content={airtelLiteIcn} />
    </Helmet>
  )
}
