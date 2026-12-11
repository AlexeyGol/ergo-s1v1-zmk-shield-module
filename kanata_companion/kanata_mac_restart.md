sudo cp kanata_companion/kanata_config_mac.kbd /etc/kanata/kanata.kbd && sudo launchctl kickstart -k system/dev.kanata.kanata && tail -f /var/log/kanata.log


cd kanata_companion
sudo cp kanata_config_mac.kbd /etc/kanata/kanata.kbd
sudo launchctl kickstart -k system/dev.kanata.kanata
tail -f /var/log/kanata.log

sudo launchctl bootstrap system /Library/LaunchDaemons/dev.kanata.kanata.plist

