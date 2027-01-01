from rest_framework.authentication import TokenAuthentication, get_authorization_header


class FlexibleTokenAuthentication(TokenAuthentication):
    """Accepts both `Authorization: Token <key>` and `Authorization: Bearer <key>`."""

    def authenticate(self, request):
        auth = get_authorization_header(request).split()
        if not auth:
            return None
        prefix = auth[0].decode('utf-8', errors='ignore').lower()
        if prefix not in ('token', 'bearer'):
            return None
        if len(auth) == 1 or len(auth) > 2:
            return super().authenticate(request)
        try:
            token = auth[1].decode()
        except UnicodeError:
            return super().authenticate(request)
        return self.authenticate_credentials(token)
