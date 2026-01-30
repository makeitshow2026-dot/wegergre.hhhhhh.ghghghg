import React, { useEffect, useState } from 'react';
import Overlay from '../../components/Overlay';
import WelcomeQsg from './component/WelcomeQsg';
import AddToHomeScreenQsg from './component/AddToHomeScreenQsg';
import BuyAirtimeBundleQsg from './component/BuyAirtimeBundleQsg';
import AMQsg from './component/AMQsg';
import QsgFooterCTA from './component/QsgFooterCTA';
import AMOptionsQsg from './component/AMOptionsQsg';
import { firstLoginPostQSG, QSG_STATES, showQsgAfterInterval } from './constants';
import { useDispatch, useSelector } from 'react-redux';
import { callGetUserInfo, callSetUserPreferences } from '../../Redux/slices/homeSlice';
import { getPhoneNumberFromLs } from '../../utils/commonUtils';
import { RootState } from '../../Redux';
import "./style.scss";
import { eventCategory, QSG_EVENTS } from '../../data/events';
import { sendGA4Event } from '../../services/ga4';

const QSG = () => {
  const [currState, setCurrState] = useState(QSG_STATES.WELCOME),
    userConfig = useSelector((state: RootState) => state?.home?.userInfo?.userConfig),
    dispatch = useDispatch();

  const states = [
    QSG_STATES.WELCOME,
    QSG_STATES.ADD_TO_HOME_SCREEN,
    QSG_STATES.BUY_AIRTIME_AND_BUNDLE,
    QSG_STATES.AM_BAL_OPTION,
    QSG_STATES.SEND_MONEY,
    QSG_STATES.WITHDRAW_CASH,
    QSG_STATES.BUY_GOODS,
    QSG_STATES.PAY_BILL
  ];

  useEffect(() => {
    sendGA4Events();
  }, [currState]);

  function sendGA4Events() {
    switch (currState) {
      case QSG_STATES.WELCOME:
        sendGA4Event({ category: eventCategory.QSG, action: QSG_EVENTS.QSG_WELCOME_VIEWED });
        break;
      case QSG_STATES.ADD_TO_HOME_SCREEN:
        sendGA4Event({ category: eventCategory.QSG, action: QSG_EVENTS.QSG_ADD_TO_HOME_VIEWED });
        break;
      case QSG_STATES.BUY_AIRTIME_AND_BUNDLE:
        sendGA4Event({ category: eventCategory.QSG, action: QSG_EVENTS.QSG_ADD_TO_HOME_VIEWED });
        break;
      case QSG_STATES.AM_BAL_OPTION:
        sendGA4Event({ category: eventCategory.QSG, action: QSG_EVENTS.QSG_AM_VIEWED });
        break;
      case QSG_STATES.SEND_MONEY:
      case QSG_STATES.WITHDRAW_CASH:
      case QSG_STATES.BUY_GOODS:
        sendGA4Event({ category: eventCategory.QSG, action: QSG_EVENTS.QSG_AM_OPTIONS_VIEWED });
        break;
      default:
        sendGA4Event({ category: eventCategory.QSG, action: QSG_EVENTS.QSG_WELCOME_VIEWED });
    }
  }

  function handleSkipAndFinish() {
    const userPrefPayload: {
      data: {
        msisdn: string;
        firstLoginPostQSG?: boolean;
        showQsgAfterInterval?: boolean;
        qsgCompleted?: boolean;
      };
      successCallback: () => void;
    } = {
      data: {
        msisdn: getPhoneNumberFromLs(),
        qsgCompleted: true
      },
      successCallback: function () {
        const userInfoPayload = {
          data: { msisdn: getPhoneNumberFromLs() }
        };
        dispatch(callGetUserInfo(userInfoPayload));
      }
    };
    if (userConfig?.firstLoginPostQSG)
      userPrefPayload.data[firstLoginPostQSG] = false;
    if (userConfig?.showQsgAfterInterval)
      userPrefPayload.data[showQsgAfterInterval] = false;
    dispatch(callSetUserPreferences(userPrefPayload));
  }

  function handleNextClick(e: React.MouseEvent) {
    e?.stopPropagation();
    const currentIndex = states.indexOf(currState);
    if (currentIndex < states.length - 1) {
      setCurrState(states[currentIndex + 1]);
    }
  }

  function handlePrevClick(e: React.MouseEvent) {
    e?.stopPropagation();
    const currentIndex = states.indexOf(currState);
    if (currentIndex > 0) {
      setCurrState(states[currentIndex - 1]);
    }
  }

  function showPrevCta() {
    return states.indexOf(currState) > 1;
  }

  function showFinishCta() {
    return states.indexOf(currState) === states.length - 1;
  }


  function getRenderState() {
    switch (currState) {
      case QSG_STATES.WELCOME:
        return <WelcomeQsg />;
      case QSG_STATES.ADD_TO_HOME_SCREEN:
        return <AddToHomeScreenQsg />;
      case QSG_STATES.BUY_AIRTIME_AND_BUNDLE:
        return <BuyAirtimeBundleQsg />;
      case QSG_STATES.AM_BAL_OPTION:
        return <AMQsg />;
      case QSG_STATES.SEND_MONEY:
      case QSG_STATES.WITHDRAW_CASH:
      case QSG_STATES.BUY_GOODS:
      case QSG_STATES.PAY_BILL:
        return <AMOptionsQsg state={currState} />;
      default:
        return <WelcomeQsg />;
    }
  }

  function clickOutside(e: React.MouseEvent) {
    e?.stopPropagation();
    handleNextClick(e);
  }

  return (
    <div className="QSG" onClick={e => clickOutside(e)}>
      <Overlay>
        {getRenderState()}
        <QsgFooterCTA isShowPrevCta={showPrevCta()} handleNextClick={handleNextClick} handleSkipAndFinish={handleSkipAndFinish} handlePrevClick={handlePrevClick} isFinish={showFinishCta()} />
      </Overlay>
    </div>
  )
}

export default QSG;