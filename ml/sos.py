"""
sos.py
======
SOS Trigger & Twilio Voice Call Service
For Rozgar Sathi | Team Sentinel

Calls the emergency contact with a professionally recorded text-to-speech
message stating the user's name and exact GPS coordinates.

Developer: Himanshu Rajak (lead)
"""

import os
import logging
from twilio.rest import Client
from twilio.base.exceptions import TwilioRestException

logger = logging.getLogger(__name__)

def trigger_sos(user_name: str, lat: float, lng: float, emergency_contact: str) -> dict:
    """
    Triggers a Twilio phone call and SMS to the emergency contact.
    """
    twilio_sid = os.getenv("TWILIO_ACCOUNT_SID")
    twilio_token = os.getenv("TWILIO_AUTH_TOKEN")
    from_number = os.getenv("TWILIO_PHONE_NUMBER")

    # If keys are missing, return a simulated success (perfect for hackathon demo without paying Twilio)
    if not twilio_sid or not twilio_token or not from_number:
        logger.warning("Twilio keys not found in .env. Running in SIMULATED mode for demo.")
        return {
            "status": "simulated",
            "message": f"SIMULATED: Twilio call initiated to {emergency_contact}",
            "call_sid": "sim_call_84849202"
        }

    try:
        client = Client(twilio_sid, twilio_token)

        # 1. TwiML (The voice message that speaks when they pick up)
        # Using Hindi AWS Polly Voice (Aditi) for a clear, natural-sounding message.
        twiml_message = f'''
        <Response>
            <Say language="hi-IN" voice="Polly.Aditi">
                Namaste. Yeh Rozgar Sathi se urgent alert hai. {user_name} ko madad chahiye. 
                Unka location hai latitude {lat} aur longitude {lng}. 
                Kripya unse turant sampark karein. Yeh message Rozgar Sathi safety system ne bheja hai.
            </Say>
            <Pause length="2"/>
            <Say language="hi-IN" voice="Polly.Aditi">Yeh message doosri baar dohraya ja raha hai. {user_name} ko madad chahiye.</Say>
        </Response>
        '''

        # 2. Make the phone call
        call = client.calls.create(
            twiml=twiml_message,
            to=emergency_contact,
            from_=from_number
        )

        # 3. Send the backup SMS with Google Maps link
        maps_link = f"https://maps.google.com/?q={lat},{lng}"
        sms = client.messages.create(
            body=f"🚨 ROZGAR SATHI EMERGENCY ALERT: {user_name} needs help immediately! Location: {maps_link}",
            from_=from_number,
            to=emergency_contact
        )

        logger.info(f"SOS triggered! Call SID: {call.sid}, SMS SID: {sms.sid}")

        return {
            "status": "success",
            "message": "Help is on the way. Call and SMS dispatched.",
            "call_sid": call.sid,
            "sms_sid": sms.sid
        }

    except TwilioRestException as e:
        logger.error(f"Twilio API Error: {e}")
        return {
            "status": "error",
            "error_msg": str(e)
        }
    except Exception as e:
        logger.error(f"Unexpected SOS error: {e}")
        return {
            "status": "error",
            "error_msg": str(e)
        }
