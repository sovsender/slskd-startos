FROM python:3.11-slim@sha256:d53230baf257e695b3d3096b8bfe47bb24ebde171eb74b9d3c5164cf017849cf

ARG SOULARR_COMMIT=4c80ecd4c7a82c63eda70a735fc639b81bcf72db

ADD https://github.com/mrusse/soularr.git#${SOULARR_COMMIT} /src

WORKDIR /app

RUN cp /src/soularr.py /src/LICENSE /app/ \
    && grep -viE '^(flask|waitress)' /src/requirements.txt > /tmp/requirements.txt \
    && pip install --no-cache-dir -r /tmp/requirements.txt \
    && rm -rf /src /tmp/requirements.txt \
    && useradd --uid 1000 --no-create-home --home-dir /nonexistent --shell /usr/sbin/nologin soularr

ENV PYTHONUNBUFFERED=1 \
    IN_DOCKER=Yes

USER soularr

CMD ["python", "-u", "/app/soularr.py"]
