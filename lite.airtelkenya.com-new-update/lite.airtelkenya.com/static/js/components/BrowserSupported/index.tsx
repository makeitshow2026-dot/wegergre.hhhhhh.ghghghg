import React from 'react'
import { browserIcns } from '../../config/icons';
import { BROWSER_LIST_DASHBOARD_DESCRIPTION, BROWSER_LIST_DESCRIPTION } from '../../data/constants';
import Icon from '../Icon';
import useText from '../../hooks/useText';

interface Props {
  isDashboardScreen: boolean
}

const BrowserSuported = ({ isDashboardScreen }: Props) => {
  const { getText } = useText();
  return (
    <>
      <div className="browser-list-description text-center w-[70%] mx-auto text-textColorSecondary text-12">
        <div dangerouslySetInnerHTML={{ __html: getText(isDashboardScreen ? BROWSER_LIST_DASHBOARD_DESCRIPTION : BROWSER_LIST_DESCRIPTION) }} />
      </div>
      <div className="logos-ctn flex justify-center pb-32 mt-20">
        {Object.values(browserIcns).map((logo, i) => {
          return (
            <React.Fragment key={i}>
              <Icon name={logo} width={42} height={42} className="w-42 h-42 mr-4" />
            </React.Fragment>
          );
        })}
      </div>
    </>
  )
}

export default BrowserSuported